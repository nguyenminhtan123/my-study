import { useEffect, useState } from "react";

import { SOCIAL_NAME } from "./Account";
import { Draft, MyCard, loadDraft, logOut, loggedIn, recallCards, saveToAccount } from "./store";
import { Header, Link, go } from "./ui";

/** The cards of this browser, the one being written first. */
export const MyCards = ({ draft, cards }: { draft: Draft | null; cards: MyCard[] }) => {
  const names = draft && [draft.form.groom, draft.form.bride].map((s) => s.trim()).filter(Boolean).join(" & ");
  return (
    <ul>
      {draft && (
        <li>
          <span>
            <b>{names || "Thiệp chưa đặt tên"}</b>
            <small>Đang làm dở, lưu trên máy này</small>
          </span>
          <Link className="btn small" href={`/?mau=${draft.form.templateId}`}>
            Làm tiếp
          </Link>
        </li>
      )}
      {cards.map((c) => (
        <li key={c.code}>
          <span>
            <b>{c.names}</b>
            <small>{c.mark === "luu" ? "Đã lưu vào tài khoản" : "Lưu trên máy này"}</small>
          </span>
          <Link className="btn small" href={`/?sua=${c.code}#${c.key}`}>
            Quản lý
          </Link>
        </li>
      ))}
    </ul>
  );
};

/** "/?vao=toi": where logging in leads, with or without cards. */
const MinePage = () => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cards, setCards] = useState<MyCard[] | null>(null);
  const by = loggedIn();
  useEffect(() => {
    const before = document.title;
    document.title = "Thiệp của tôi · Thiệp Cưới Nhà Tee";
    loadDraft().then(setDraft);
    recallCards().then(setCards);
    saveToAccount().then(recallCards).then(setCards);
    return () => {
      document.title = before;
    };
  }, []);
  const leave = async () => {
    await logOut();
    go("/", true);
  };
  return (
    <>
      <Header own />
      <main className="manage mine">
        <h1>Thiệp của tôi</h1>
        {by && (
          <p className="lead">
            Đã đăng nhập bằng {by === "sdt" ? "số điện thoại" : SOCIAL_NAME[by]}.{by !== "sdt" && " Thiệp tạo trên máy này tự lưu vào tài khoản."}
          </p>
        )}
        {cards && !cards.length && !draft && (
          <div className="none">
            <p>Hai bạn chưa có thiệp nào.</p>
            <a className="btn main" href="/#mau">
              Tạo thiệp
            </a>
          </div>
        )}
        {cards && (cards.length > 0 || draft) && <MyCards draft={draft} cards={cards} />}
        <div className="row end">
          {cards && (cards.length > 0 || draft) ? <a href="/#mau">Tạo thiệp mới</a> : <Link href="/">Về trang chủ</Link>}
          {by ? (
            <button type="button" className="btn" onClick={leave}>
              Đăng xuất
            </button>
          ) : (
            <Link className="btn" href="/?vao=1">
              Đăng nhập
            </Link>
          )}
        </div>
      </main>
    </>
  );
};

export default MinePage;
