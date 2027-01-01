import { useEffect, useState } from "react";

import { TEMPLATES } from "../catalog";
import { supabase } from "../supabase";
import { Head, Stats, usePages } from "../ui";

type Row = { name: string; views: number; visits: number };
type Report = Partial<Record<"day" | "page" | "country" | "device" | "os" | "browser" | "source", Row[]>>;

const lands = new Intl.DisplayNames("vi", { type: "region" });
const landOf = (c: string) => {
  try {
    return c === "??" ? "Không rõ" : (lands.of(c) ?? c);
  } catch {
    return c;
  }
};
const dayOf = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
const PAGES: Record<string, string> = {
  "/": "Trang chủ", "/login": "Đăng nhập", "/my-cards": "Thiệp của tôi", "/thiep": "Khách xem thiệp", "/slide": "Xem slide", "/quan-ly": "Trang quản lý thiệp",
  "/thu": "Xem thử nhanh", "/tao": "Điền thông tin", "/tao-xong": "Tạo xong thiệp", "/slide-mau": "Slide mẫu", "/xem-thu": "Xem mẫu",
  "/thanh-toan": "Mở khung thanh toán", "/thanh-toan-xong": "Trả tiền xong", "/slide-them-anh": "Thêm ảnh vào slide",
  "/slide-them-nhac": "Thêm nhạc vào slide", "/slide-tai-ve/ngang": "Tải video ngang", "/slide-tai-ve/doc": "Tải video dọc",
};
const pageOf = (p: string) => {
  const [, kind, id] = p.split("/");
  const t = TEMPLATES.find((x) => x.id === id)?.name;
  if (PAGES[p]) return PAGES[p];
  return t && PAGES[`/${kind}`] ? `${PAGES[`/${kind}`]}: ${t}` : p;
};

const Table = ({ title, rows, name, by = "views", unit }: { title: string; rows?: Row[]; name: (s: string) => string; by?: "views" | "visits"; unit: string }) => {
  const all = (rows ?? []).filter((r) => r[by] > 0);
  const { shown, pager } = usePages(all, 8, rows);
  const most = Math.max(1, ...all.map((r) => r[by]));
  return (
    <div className="card visits">
      <h3>{title}</h3>
      {!all.length && <p className="muted small">Chưa có.</p>}
      <ul>
        {shown.map((r) => (
          <li key={r.name}>
            <span>{name(r.name)}</span>
            <b>
              {r[by].toLocaleString("vi-VN")} <small>{unit}</small>
            </b>
            <i style={{ width: `${(r[by] / most) * 100}%` }} />
          </li>
        ))}
      </ul>
      {pager}
    </div>
  );
};

/** Who opens the public site: counted by the site itself, as daily totals (free_visits). */
const VisitsPage = () => {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let gone = false;
    supabase.rpc("free_visits_report", { p_days: days }).then(({ data, error }) => {
      if (gone) return;
      if (error) setError(error.message);
      else setData(data as Report);
    });
    return () => {
      gone = true;
    };
  }, [days]);
  const sum = (k: "views" | "visits") => (data?.day ?? []).reduce((n, r) => n + r[k], 0).toLocaleString("vi-VN");
  return (
    <section>
      <Head title="Chi tiết truy cập">
        <a className="back" href="#/">
          ‹ Tổng quan
        </a>
      </Head>
      <div className="chips">
        {[1, 7, 30, 90].map((d) => (
          <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>
            {d === 1 ? "Hôm nay" : `${d} ngày`}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Đang tải…</p>}
      {data && (
        <>
          <Stats
            items={[
              { label: "Lượt ghé", value: sum("visits") },
              { label: "Trang đã xem", value: sum("views") },
            ]}
          />
          <div className="visits-grid">
            <Table title="Theo ngày" rows={data.day} name={dayOf} by="visits" unit="lượt" />
            <Table title="Trang" rows={data.page} name={pageOf} unit="lần" />
            <Table title="Quốc gia" rows={data.country} name={landOf} by="visits" unit="lượt" />
            <Table title="Đến từ" rows={data.source} name={(s) => s || "Bấm thẳng link"} by="visits" unit="lượt" />
            <Table title="Thiết bị" rows={data.device} name={(s) => s} by="visits" unit="lượt" />
            <Table title="Trình duyệt" rows={data.browser} name={(s) => s} by="visits" unit="lượt" />
            <Table title="Hệ điều hành" rows={data.os} name={(s) => s} by="visits" unit="lượt" />
          </div>
        </>
      )}
    </section>
  );
};

export default VisitsPage;
