import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onSessionEnded } from "../lib/api";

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

  // A session that ends while the app is open goes to the login page instead of failing at every click.
  useEffect(() => onSessionEnded(() => setUser(null)), []);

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

  // For accounts made before the 18+ age gate.
  const confirmAge = useCallback(async () => {
    const { data } = await api.post("/auth/confirm-age");
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    setSignedOut(true);
    setUser(null);
  }, []);

  // Ends the session on every device, this one included.
  const logoutEverywhere = useCallback(async () => {
    await api.post("/auth/logout-all");
    setSignedOut(true);
    setUser(null);
  }, []);

  // Name, learner profile, first-run questions.
  const updateMe = useCallback(async (changes) => {
    const { data } = await api.patch("/auth/me", changes);
    setUser(data.user);
    return data.user;
  }, []);

  const changePassword = useCallback(async (current, next) => {
    const { data } = await api.post("/auth/password", { current, next });
    return data.msg;
  }, []);

  const deleteAccount = useCallback(async (password) => {
    await api.delete("/auth/me", { data: { password } });
    setSignedOut(true);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading: user === undefined,
      signedOut,
      login,
      register,
      confirmAge,
      logout,
      logoutEverywhere,
      updateMe,
      changePassword,
      deleteAccount,
    }),
    [user, signedOut, login, register, confirmAge, logout, logoutEverywhere, updateMe, changePassword, deleteAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
