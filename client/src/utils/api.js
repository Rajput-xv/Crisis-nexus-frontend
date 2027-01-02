import { useCallback, useEffect, useState } from "react";

const BASE_URL = (import.meta.env.REACT_APP_API_URL ?? "").replace(/\/$/, "");
function refreshInterval(path) {
  if (path.startsWith("/api/incidents") || path.startsWith("/api/admin")) return 60_000;
  if (path.startsWith("/api/weather") || path === "/api/resources") return 5 * 60_000;
  return 10 * 60_000;
}

export async function api(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const timeout = AbortSignal.timeout?.(25_000);
  const response = await fetch(BASE_URL + path, {
    method,
    headers,
    signal: signal && timeout && AbortSignal.any ? AbortSignal.any([signal, timeout]) : (signal ?? timeout),
    body: body && JSON.stringify(body),
  }).catch((error) => {
    if (error.name === "AbortError") throw error;
    throw new Error("We can’t reach Crisis Nexus. Check your connection and try again.");
  });
  const data = await response.json().catch(() => null);
  // The API always answers with JSON. A success without it came from something else, such as the site's own index.html.
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.message ?? "Something went wrong. Please try again."), { status: response.status });
  }
  return data;
}

// Each answer belongs to one URL and one session. Retire it after a failed refresh.
export function useApi(path, request = api) {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = result.path === path && result.request === request ? result : {};

  useEffect(() => {
    if (!path) return;
    let controller;
    let timer;
    let due = 0;
    const interval = refreshInterval(path);
    async function refresh() {
      if (controller || (document.hidden && due)) return;
      clearTimeout(timer);
      controller = new AbortController();
      const { signal } = controller;
      try {
        const data = await request(path, { signal });
        if (!signal.aborted) setResult({ path, request, data, loadedAt: Date.now() });
      } catch ({ message }) {
        if (!signal.aborted) setResult({ path, request, error: message });
      } finally {
        controller = null;
        if (!signal.aborted) {
          due = Date.now() + interval;
          timer = setTimeout(refresh, interval);
        }
      }
    }
    const resume = () => !document.hidden && Date.now() >= due && refresh();
    refresh();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", refresh);
      clearTimeout(timer);
      controller?.abort();
    };
  }, [path, request, version]);

  function update(change) {
    setResult((last) =>
      last.path === path && last.request === request && last.data
        ? { ...last, data: change(last.data), loadedAt: Date.now() }
        : last,
    );
  }

  return { data: current.data, loadedAt: current.loadedAt, error: current.error, reload, update };
}

export function useSubmit(action) {
  const [state, setState] = useState({});

  async function submit(event) {
    event.preventDefault();
    if (state.busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form, event.nativeEvent.submitter);
    setState({ busy: true });
    try {
      await action(Object.fromEntries(fields), form);
      setState({});
    } catch (error) {
      setState({ error: error.message });
    }
  }

  return { ...state, submit };
}
