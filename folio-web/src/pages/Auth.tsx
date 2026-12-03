import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { User } from "../lib/auth";

const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
type Session = { token: string; user: User };

export default function Auth({ mode }: { mode: "login" | "register" }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const googleRef = useRef<HTMLDivElement>(null);

  const done = (s: Session) => { login(s.token, s.user); navigate(s.user.role === "admin" ? "/admin" : "/"); };

  useEffect(() => {
    if (!GOOGLE_ID || !googleRef.current) return;
    const init = () => {
      const g = (window as any).google?.accounts?.id;
      if (!g) return;
      g.initialize({
        client_id: GOOGLE_ID,
        callback: (r: { credential: string }) =>
          api.post<Session>("/auth/google", { credential: r.credential }).then(done).catch((e) => setError(e.message)),
      });
      g.renderButton(googleRef.current, { theme: "outline", size: "large", shape: "pill", width: 320 });
    };
    if ((window as any).google?.accounts) return init();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = init;
    document.head.appendChild(s);
  }, []); // eslint-disable-line

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      done(await api.post<Session>(`/auth/${mode}`, mode === "login" ? { email: form.email, password: form.password } : form));
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="pg">
      <SiteHeader />
      <main className="pg-main pg-narrow">
        <div className="eyebrow">{mode === "login" ? "WELCOME BACK" : "JOIN THE READERS"}</div>
        <h1 className="pg-title">{mode === "login" ? <>Pick up where <em>you left off.</em></> : <>Make a little <em>room for stories.</em></>}</h1>
        <form onSubmit={submit} className="pg-form">
          {mode === "register" && <label className="pg-field">Your name<input value={form.name} onChange={set("name")} required maxLength={80} /></label>}
          <label className="pg-field">Email<input type="email" value={form.email} onChange={set("email")} required /></label>
          <label className="pg-field">Password<input type="password" value={form.password} onChange={set("password")} required minLength={mode === "register" ? 8 : 1} /></label>
          {error && <p className="pg-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy}>{mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        {GOOGLE_ID && (<><p className="pg-or">or</p><div ref={googleRef} className="pg-google" /></>)}
        <p className="pg-muted">
          {mode === "login" ? <>New here? <Link to="/register">Create an account</Link></> : <>Already a reader? <Link to="/login">Sign in</Link></>}
        </p>
      </main>
    </div>
  );
}
