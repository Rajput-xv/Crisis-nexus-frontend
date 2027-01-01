import { useCallback, useEffect, useState } from "react";

const BASE_URL = (import.meta.env.REACT_APP_API_URL ?? "").replace(/\/$/, "");
const STALE_MS = 10 * 60_000;

export async function api(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(BASE_URL + path, { method, headers, signal, body: body && JSON.stringify(body) }).catch(
    (error) => {
      if (error.name === "AbortError") throw error;
      throw new Error("We can’t reach Crisis Nexus. Check your connection and try again.");
    },
  );
  const data = await response.json().catch(() => null);
  // The API always answers with JSON. A success without it came from something else, such as the site's own index.html.
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.message ?? "Something went wrong. Please try again."), { status: response.status });
  }
  return data;
}

// The last answers, kept per `request` so that they are gone after signing out.
const answers = new WeakMap();

function answersFor(request) {
  if (!answers.has(request)) answers.set(request, new Map());
  return answers.get(request);
}

// A page that was open before shows its last answer at once and then refreshes, so Back also lands at the right height.
export function useApi(path, request = api) {
  const known = answersFor(request);
  const [{ error, loadedAt }, setResult] = useState({});
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((last) => last + 1), []);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setResult({});
    request(path, { signal: controller.signal })
      .then((data) => {
        known.set(path, data);
        setResult({ loadedAt: Date.now() });
      })
      .catch(({ message }) => controller.signal.aborted || setResult({ error: message }));
    return () => controller.abort();
  }, [path, request, known, version]);

  // Phones bring old tabs back without loading them again, and some screens stay on all day.
  useEffect(() => {
    const refresh = () => !document.hidden && Date.now() - loadedAt > STALE_MS && reload();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadedAt, reload]);

  function update(change) {
    known.set(path, change(known.get(path)));
    setResult({ loadedAt: Date.now() });
  }

  return { data: known.get(path), error, reload, update };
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
