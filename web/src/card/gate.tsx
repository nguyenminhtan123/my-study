import "./trial.css";

/** What a guest sees first on a card that is not paid for yet. The couple's own device goes straight to the card. */
const Gate = ({ names, onOpen }: { names: string; onOpen: () => void }) => (
  <main className="gate">
    <div>
      <h1>Bản xem thử</h1>
      <p>
        Thiệp cưới của <b>{names}</b> chưa được kích hoạt. Thông tin mừng cưới và phần xác nhận tham dự chưa hoạt động.
      </p>
      <button type="button" onClick={onOpen}>
        Xem bản thử
      </button>
      <small>Thiệp Cưới Nhà Tee</small>
    </div>
  </main>
);

export default Gate;
