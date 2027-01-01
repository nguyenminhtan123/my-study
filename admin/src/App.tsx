import { Session } from "@supabase/supabase-js";
import { FormEvent, Suspense, lazy, useEffect, useState } from "react";

import EditPage from "./pages/Edit";
import FreePage from "./pages/Free";
import GeminiPage from "./pages/Gemini";
import GuestsPage from "./pages/Guests";
import ListPage from "./pages/List";
import PayPage from "./pages/Pay";
import ReportPage from "./pages/Report";
import RsvpsPage from "./pages/Rsvps";
import VisitsPage from "./pages/Visits";
import { supabase } from "./supabase";
import { Icon, IconName } from "./ui";

// the slideshow page brings its own fonts and video encoder: loaded only when opened
const SlidePage = lazy(() => import("./pages/Slide"));

// Simple hash routes: #/ overview, #/cards list, #/new, #/edit/<code>, #/guests/<code>, #/rsvps/<code>, #/slide/<code>, #/free/<filter>, #/pay, #/visits, #/gemini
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

const NAV: { page: string; label: string; icon: IconName }[] = [
  { page: "", label: "Tổng quan", icon: "chart" },
  { page: "free", label: "Thiệp khách", icon: "people" },
  { page: "pay", label: "Tiền", icon: "money" },
  // what the shop makes itself
  { page: "cards", label: "Thiệp shop", icon: "cards" },
  { page: "gemini", label: "Vẽ hình", icon: "picture" },
];
// one card's own pages: they belong to the list; the first three have a save bar at the bottom on phones
const CARD_PAGES = ["new", "edit", "slide", "guests", "rsvps"];

const Brand = () => (
  <a href="#/" className="brand">
    <span className="mark" aria-hidden="true">
      囍
    </span>
    <span>
      Nhà Tee <small>Trang quản lý</small>
    </span>
  </a>
);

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
      <Brand />
      <h1>Đăng nhập</h1>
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

  const inCard = CARD_PAGES.includes(route.page);
  const here = inCard ? "cards" : NAV.some((n) => n.page === route.page) ? route.page : "";
  const out = () => supabase.auth.signOut();

  return (
    <div className={`shell ${inCard && CARD_PAGES.indexOf(route.page) < 3 ? "has-bar" : ""}`}>
      <header className="side">
        <Brand />
        <nav>
          {NAV.map((n) => (
            <a key={n.page} className={n.page === "cards" ? "apart" : undefined} href={`#/${n.page}`} aria-current={here === n.page ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </a>
          ))}
        </nav>
        <div className="who">
          <span className="small">{session.user.email}</span>
          <button onClick={out} title="Đăng xuất">
            <Icon name="out" />
            <span>Đăng xuất</span>
          </button>
        </div>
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
        {route.page === "free" && <FreePage key={route.code} filter={route.code} />}
        {route.page === "pay" && <PayPage />}
        {route.page === "visits" && <VisitsPage />}
        {route.page === "gemini" && <GeminiPage />}
        {route.page === "cards" && <ListPage />}
        {!here && route.page !== "visits" && <ReportPage />}
      </main>
    </div>
  );
};

export default App;
