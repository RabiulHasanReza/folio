import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "../components/SiteHeader";
import { ApiError, api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { User } from "../lib/auth";

const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
type Session = { token: string; user: User };

export default function Auth({ mode }: { mode: "login" | "register" }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null); // set => show the code step
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const googleRef = useRef<HTMLDivElement>(null);

  const done = (s: Session) => { login(s.token, s.user); navigate(s.user.role === "admin" ? "/admin" : "/"); };

  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);

  useEffect(() => {
    if (!GOOGLE_ID || !googleRef.current || verifyEmail) return;
    const init = () => {
      const g = (window as any).google?.accounts?.id;
      if (!g || !googleRef.current) return;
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
  }, [verifyEmail]); // eslint-disable-line

  const startVerify = (email: string, msg: string) => { setVerifyEmail(email); setCode(""); setInfo(msg); setWait(60); };

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setInfo(""); setBusy(true);
    try {
      if (mode === "login") done(await api.post<Session>("/auth/login", { email: form.email, password: form.password }));
      else {
        const r = await api.post<{ email: string }>("/auth/register", form);
        startVerify(r.email, `We sent a 6-digit code to ${r.email}.`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.data.needsVerification) startVerify(err.data.email, `Please verify your email. We sent a code to ${err.data.email}.`);
      else setError((err as Error).message);
    } finally { setBusy(false); }
  }

  async function verify(e: FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { done(await api.post<Session>("/auth/verify", { email: verifyEmail, code })); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  async function resend() {
    setError(""); setInfo("");
    try { await api.post("/auth/resend", { email: verifyEmail }); setInfo("A new code is on its way."); setWait(60); }
    catch (err) { setError((err as Error).message); }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  if (verifyEmail)
    return (
      <div className="pg">
        <SiteHeader />
        <main className="pg-main pg-narrow">
          <div className="eyebrow">ONE LAST STEP</div>
          <h1 className="pg-title">Check your <em>inbox.</em></h1>
          {info && <p className="pg-muted" role="status">{info} It expires in 10 minutes.</p>}
          <form onSubmit={verify} className="pg-form">
            <label className="pg-field">Verification code
              <input className="pg-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required autoFocus /></label>
            {error && <p className="pg-error" role="alert">{error}</p>}
            <button className="primary-button" disabled={busy || code.length !== 6}>Verify and continue</button>
          </form>
          <p className="pg-muted">
            Didn’t get it?{" "}
            <button className="text-link" onClick={resend} disabled={wait > 0}>{wait > 0 ? `Resend in ${wait}s` : "Send a new code"}</button>
            {" · "}<button className="text-link" onClick={() => { setVerifyEmail(null); setError(""); }}>Use a different email</button>
          </p>
        </main>
      </div>
    );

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
