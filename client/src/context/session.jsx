import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api, useApi } from "../utils/api";

export const EXPIRED = "Your sign-in has expired. Please sign in again.";

const SessionContext = createContext();

export const useSession = () => useContext(SessionContext);

export function useToken(key) {
  const [token, setToken] = useState(() => localStorage.getItem(key));
  const [expired, setExpired] = useState(false);

  const save = useCallback(
    (value, isExpired = false) => {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
      setToken(value);
      setExpired(isExpired);
    },
    [key],
  );

  const request = useCallback(
    async (path, options) => {
      try {
        return await api(path, { ...options, token });
      } catch (error) {
        if (error.status === 401) save(null, true);
        throw error;
      }
    },
    [token, save],
  );

  return { token, expired, save, request };
}

export function SessionProvider({ children }) {
  const { token, expired, save, request } = useToken("token");
  const { data: user } = useApi(token && "/api/users/me", request);

  const session = useMemo(
    () => ({
      user,
      expired,
      request,
      signedIn: Boolean(token),
      signIn: (answer) => save(answer.token),
      signOut: () => save(null),
    }),
    [user, expired, request, token, save],
  );

  return <SessionContext value={session}>{children}</SessionContext>;
}
