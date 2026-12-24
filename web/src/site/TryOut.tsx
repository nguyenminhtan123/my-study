import { templateName } from "./form";
import { Sheet, go } from "./ui";

/** The whole sample card, over the page. */
const TryOut = ({ id, onClose }: { id: string; onClose: () => void }) => (
  <Sheet label={`Xem thử mẫu ${templateName(id)}`} onClose={onClose}>
    <iframe src={`/card.html?xem=${id}`} title={`Mẫu ${templateName(id)}`} allow="autoplay; gyroscope; accelerometer" />
    <div className="sheet-bar">
      <button type="button" className="btn" onClick={onClose}>
        Đóng
      </button>
      <button type="button" className="btn main" onClick={() => go(`/?mau=${id}`)}>
        Dùng mẫu này
      </button>
    </div>
  </Sheet>
);

export default TryOut;
