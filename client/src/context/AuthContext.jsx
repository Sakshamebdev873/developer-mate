import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined = still checking, null = logged out
  const [user, setUser] = useState(undefined);
  // True after logging out or deleting the account, so the app sends people home, not to /login.
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    api
      .get("/auth/me")
      .then(({ data }) => setUser(data.user ?? null))
      .catch(() => setUser(null));
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    setSignedOut(false);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const { data } = await api.post("/auth/register", details);
    setSignedOut(false);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    setSignedOut(true);
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    await api.delete("/auth/me");
    setSignedOut(true);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading: user === undefined, signedOut, login, register, logout, deleteAccount }),
    [user, signedOut, login, register, logout, deleteAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
