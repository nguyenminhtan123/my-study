import { Session } from "@supabase/supabase-js";
import { FormEvent, Suspense, lazy, useEffect, useState } from "react";

import EditPage from "./pages/Edit";
import FreePage from "./pages/Free";
import GeminiPage from "./pages/Gemini";
import GuestsPage from "./pages/Guests";
import ListPage from "./pages/List";
import PayPage from "./pages/Pay";
import RsvpsPage from "./pages/Rsvps";
import VisitsPage from "./pages/Visits";
import { supabase } from "./supabase";

// the slideshow page brings its own fonts and video encoder: loaded only when opened
const SlidePage = lazy(() => import("./pages/Slide"));

// Simple hash routes: #/ list, #/new, #/edit/<code>, #/guests/<code>, #/rsvps/<code>, #/slide/<code>, #/free, #/pay, #/visits, #/gemini
const useRoute = () => {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  const [, page = "", code = ""] = hash.replace(/^#/, "").split("/");
  return { page, code: decodeURIComponent(code) };
};

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (error) setError("Sai email hoặc mật khẩu.");
  };
  return (
    <form className="login card" onSubmit={submit}>
      <h1>Quản lý thiệp cưới</h1>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label>
        Mật khẩu
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
};

const App = () => {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const route = useRoute();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return setAdmin(null);
    supabase.rpc("is_admin").then(({ data }) => setAdmin(data === true));
  }, [session]);

  if (session === undefined) return <p className="center muted">Đang tải…</p>;
  if (!session) return <Login />;
  if (admin === null)
    return <p className="center muted">Đang kiểm tra quyền…</p>;
  if (!admin)
    return (
      <div className="login card">
        <h1>Không có quyền</h1>
        <p>Tài khoản {session.user.email} chưa được cấp quyền quản lý.</p>
        <button onClick={() => supabase.auth.signOut()}>Đăng xuất</button>
      </div>
    );

  return (
    <div className="shell">
      <header className="top">
        <a href="#/" className="brand">
          Thiệp cưới · Quản lý
        </a>
        <a href="#/free" className="small">
          Khách tự làm
        </a>
        <a href="#/pay" className="small">
          Thanh toán
        </a>
        <a href="#/visits" className="small">
          Lượt truy cập
        </a>
        <a href="#/gemini" className="small">
          Vẽ hình Gemini
        </a>
        <span className="muted small">{session.user.email}</span>
        <button className="link" onClick={() => supabase.auth.signOut()}>
          Đăng xuất
        </button>
      </header>
      <main>
        {route.page === "new" && <EditPage />}
        {route.page === "edit" && <EditPage code={route.code} />}
        {route.page === "guests" && <GuestsPage code={route.code} />}
        {route.page === "rsvps" && <RsvpsPage code={route.code} />}
        {route.page === "slide" && (
          <Suspense fallback={<p className="muted">Đang tải…</p>}>
            <SlidePage code={route.code} />
          </Suspense>
        )}
        {route.page === "free" && <FreePage />}
        {route.page === "pay" && <PayPage />}
        {route.page === "visits" && <VisitsPage />}
        {route.page === "gemini" && <GeminiPage />}
        {!["new", "edit", "guests", "rsvps", "slide", "free", "pay", "visits", "gemini"].includes(route.page) && (
          <ListPage />
        )}
      </main>
    </div>
  );
};

export default App;
