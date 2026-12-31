import { useEffect, useState } from "react";

import { supabase } from "../supabase";
import { Head, Stats, usePages } from "../ui";

interface Day {
  day: string;
  money: number;
  paid: number;
  visits: number;
  fresh: number;
}
interface Report {
  /** first visits are counted since then; null: none yet */
  fresh_from: string | null;
  days: Day[];
}

const num = (n: number) => n.toLocaleString("vi-VN");
const money = (n: number) => `${num(n)}đ`;
const dayOf = (d: string) => d.split("-").reverse().join("/");
const SPANS: [number, string][] = [[1, "Hôm nay"], [7, "7 ngày"], [30, "30 ngày"], [90, "90 ngày"], [3660, "Tất cả"]];

/** Money and visits at a glance (free_report). */
const ReportPage = () => {
  const [span, setSpan] = useState(7);
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let gone = false;
    setError("");
    supabase.rpc("free_report", { p_days: span }).then(({ data, error }) => {
      if (gone) return;
      if (error) setError(error.message);
      else setData(data as Report);
    });
    return () => {
      gone = true;
    };
  }, [span]);
  const days = data?.days ?? [];
  const { shown, pager } = usePages(days, 10, span);
  const sum = (k: "money" | "paid" | "visits" | "fresh") => days.reduce((n, d) => n + d[k], 0);
  const since = data?.fresh_from;
  return (
    <section>
      <Head title="Báo cáo">
        <a className="back" href="#/visits">
          Chi tiết truy cập ›
        </a>
      </Head>
      <div className="chips">
        {SPANS.map(([n, label]) => (
          <button key={n} aria-pressed={span === n} onClick={() => setSpan(n)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Đang tải…</p>}
      {data && (
        <>
          <Stats
            items={[
              { label: "Tiền đã nhận", value: money(sum("money")) },
              { label: "Thiệp trả tiền", value: num(sum("paid")) },
              { label: "Lượt truy cập", value: num(sum("visits")) },
              { label: "Truy cập mới", value: num(sum("fresh")) },
            ]}
          />
          <table className="table report">
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Tiền</th>
                <th>Thiệp</th>
                <th>Truy cập</th>
                <th>Mới</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((d) => (
                <tr key={d.day}>
                  <td>{dayOf(d.day.slice(2))}</td>
                  <td className={d.money ? "ok" : "muted"}>{money(d.money)}</td>
                  <td>{num(d.paid)}</td>
                  <td>{num(d.visits)}</td>
                  <td>{since && d.day >= since ? num(d.fresh) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pager}
          <p className="muted small">
            Tiền là các khoản chuyển khoản có mã thiệp. Truy cập mới là trình duyệt mở trang lần đầu
            {since ? `, đếm từ ${dayOf(since)}` : ", chưa có số"}.
          </p>
        </>
      )}
    </section>
  );
};

export default ReportPage;
