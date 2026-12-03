import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, getToken, setToken } from "./api";

export type User = { id: string; name: string; email: string; avatar?: string; role: "user" | "admin" };
type Ctx = {
  user: User | null; ready: boolean; savedIds: string[];
  login: (token: string, user: User) => void; logout: () => void;
  toggleSaved: (workId: string) => Promise<boolean>;
};
const AuthContext = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const loadSaved = useCallback(() =>
    api.get<{ _id: string }[]>("/me/saved").then((l) => setSavedIds(l.map((w) => w._id))).catch(() => {}), []);

  useEffect(() => {
    if (!getToken()) return setReady(true);
    api.get<{ user: User }>("/auth/me")
      .then((r) => { setUser(r.user); return loadSaved(); })
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, [loadSaved]);

  const login = (token: string, u: User) => { setToken(token); setUser(u); loadSaved(); };
  const logout = () => { setToken(null); setUser(null); setSavedIds([]); };
  async function toggleSaved(id: string) {
    const has = savedIds.includes(id);
    await (has ? api.del(`/me/saved/${id}`) : api.post(`/me/saved/${id}`));
    setSavedIds((v) => (has ? v.filter((x) => x !== id) : [...v, id]));
    return !has;
  }
  return <AuthContext.Provider value={{ user, ready, savedIds, login, logout, toggleSaved }}>{children}</AuthContext.Provider>;
}
