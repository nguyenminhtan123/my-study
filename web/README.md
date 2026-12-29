# Web tự làm thiệp cưới miễn phí

Trang public: khách chọn một trong các mẫu của `my-wed`, điền thông tin, thêm ảnh, xem trước rồi nhận link gửi
khách mời. Không cần đăng nhập.

- Mẫu thiệp **không chép sang đây**: `vite.config.ts` đọc thẳng `my-wed/src`. Sửa mẫu ở `my-wed` là web có theo.
  Danh sách mẫu và các ô ảnh lấy từ `admin/src/catalog.ts`; thêm mẫu mới vào đó là hiện trên web.
- Xem thử nhanh (`src/site/Quick.tsx`, `/?thu=t33`): trang chủ chỉ hỏi tên hai bạn và ảnh, bấm là thấy cả thiệp lẫn slide, đổi mẫu
  tại chỗ, tạo link luôn. Thiệp ở đây tự mở (`?nhanh=1`, danh sách `OPENERS` trong `src/card/main.tsx`: mẫu mới có màn mở đầu phải chạm
  thì thêm vào). "Điền thêm" sang biểu mẫu đủ mục `/?mau=t33`. Ba nơi dùng chung một bản nháp (`src/site/draft.ts`).
- Bản nháp (cả ảnh) nằm trên máy của khách cho tới khi bấm "Tạo link thiệp".
- Mỗi thiệp có hai link: `/t/<mã>` cho khách mời (thêm `?khach=<tên>` để ghi tên; dạng cũ `/?thiep=<mã>` vẫn mở được) và `/?sua=<mã>#<khóa>` để cô
  dâu chú rể sửa, đọc lời chúc, tải danh sách, xóa thiệp. Mất link quản lý thì không lấy lại được: máy chủ chỉ lưu
  mã băm của khóa.
- Không có mục nào bắt buộc: ô để trống dùng dữ liệu mẫu (`SAMPLE` trong `src/site/form.ts`, ảnh mẫu của mẫu thiệp), trang quản
  lý nhắc mục nào còn là mẫu. Riêng tài khoản mừng cưới không bao giờ có mẫu, để khách không chuyển nhầm tiền.
- `/slide/<mã>`: slide cưới làm từ chính thiệp đó (`src/slide/`), phát toàn màn hình có nhạc hoặc tải về MP4. Slide luôn ngang: màn hình ngang thì tràn hết, điện thoại cầm dọc và bản xem trước thì chiếu trên sân khấu tiệc cưới (`Stage.tsx`). Phần vẽ và màu
  theo mẫu dùng chung với trang admin (`admin/src/slide/`). `/slide/t33` là bản mẫu.
  Slide chiếu nền suốt tiệc: tên hai bạn hiện một lần lúc đầu, sau đó ảnh chạy vòng liên tục, mỗi vòng xếp cạnh ảnh khác. Trang
  "Cảm ơn" chỉ có trong video. Nút **Thêm ảnh, nhạc** nhận đến 200 ảnh và 50 bài nhạc (phát lần lượt, video cũng ghép đủ), chỉ lưu trên máy đang mở (`src/slide/mine.ts`, IndexedDB),
  không lên máy chủ; mở slide trên máy khác thì chỉ có ảnh của thiệp.
- Đếm lượt truy cập: Vercel → project → **Analytics** (trang, quốc gia, thiết bị, hệ điều hành, trình duyệt, nguồn).
  `src/track.ts` chỉ gửi loại trang (`/thiep`, `/slide`, `/tao/t33`, `/tao-xong/t33`, `/quan-ly`...), không gửi mã thiệp, khóa hay
  tên khách. `/tao-xong/...` là số thiệp đã tạo.
- `/t/<mã>` do `api/card.js` trả về (`/slide/<mã>` cũng vậy): ghi sẵn tên hai bạn, ngày cưới và ảnh để Zalo, Facebook hiện khung xem trước.
  Thiệp của shop (tạo trong admin) cũng mở bằng link này.
- `/mau/<tên mẫu>`: trang riêng từng mẫu cho Google, dựng sẵn thành HTML lúc build (`prerender.mjs`), cùng `sitemap.xml`
  và `robots.txt`. Mẫu mới thì thêm lời tả vào `src/site/templates.ts`.
- Thiệp của khách và link quản lý được đánh dấu `noindex` (`vercel.json`, `api/card.js`), không hiện trên Google.
- `public/google….html` là file xác minh Google Search Console, **đừng xóa**: mất file là mất quyền xem.
- Có tên miền riêng thì gắn vào Vercel, sửa `SITE` trong `web/prerender.mjs` và `admin/src/catalog.ts` rồi deploy lại.
- Mở trên máy tính (`src/card/desk.tsx`): như cuốn thiệp mở trên nền trơn, trang trái ảnh cưới chạy lần lượt kèm tên dâu rể và tên khách, trang phải là thiệp cỡ
  điện thoại, bên cạnh chỉ có nút Chỉ đường và Lưu lịch. Màu nền theo mẫu nằm ở `TONES`; mẫu mới không khai thì dùng kem vàng.
  Thứ tự: thiệp tải xong → trang trái mở hẳn → màn hình chờ mờ hết → hiệu ứng trong thiệp và ảnh bên trái mới chạy.

## Dữ liệu

`my-wed/supabase/free.sql`: bảng `free_*` và kho ảnh `free`, tách hẳn khỏi thiệp của shop. Thiệp miễn phí **không mở
được trong Mini App**, vì ảnh do người lạ tải lên chưa ai kiểm duyệt.

- Giới hạn: 300 thiệp/ngày toàn trang; mỗi địa chỉ mạng 15 thiệp/ngày, 4 thiệp/10 phút, 5 thiệp/ngày còn tên hoặc ngày cưới mẫu;
  60 file ảnh/thiệp, 1000 lời đáp/thiệp (sửa số trong file SQL rồi chạy lại).
- Tự hủy link không dùng (`free_due`, chạy mỗi ngày lúc 2 giờ sáng qua `api/clean.js`, lịch trong `vercel.json`):
  - Còn tên hoặc ngày cưới mẫu, hoặc tên gõ bừa: hủy sau 7 ngày cô dâu chú rể không sửa và không mở link quản lý, xóa hẳn cả ảnh sau 30 ngày nữa.
  - Đã điền đủ: hủy khi 90 ngày không ai mở, **không xóa**. Mở link quản lý là dùng lại được.
  - Có khách trả lời thì không tự hủy. Tạo dở dang (chưa có link) xóa sau 1 ngày.
- Xem thiệp nào đang dùng, hủy hoặc mở lại bằng tay: trang admin → **Khách tự làm**.
- Chặn máy và AI vào trang tạo thiệp: `robots.txt`; `vercel.json` đẩy các bot tự xưng tên (GPTBot, ClaudeBot, curl...) khỏi `/?thu=`, `/?mau=`;
  trang báo dừng khi trình duyệt do chương trình điều khiển (`navigator.webdriver`); máy chủ từ chối tạo thiệp (`free_is_robot`). Trang chủ và
  trang mẫu vẫn mở cho Google. Bot cố giả làm người thật vẫn qua được, khi đó chỉ còn các giới hạn ở trên; cần chắc hơn thì gắn Cloudflare Turnstile.
- Thiệp tự đóng sau ngày cưới 30 ngày. Dữ liệu và ảnh của thiệp đã điền đủ vẫn còn trong Supabase.
- Gỡ một thiệp xấu: Supabase → Table Editor → `free_invitations` → đặt `hidden` = true, hoặc bấm **Hủy link** trong trang admin.

## Thu phí (đã làm xong, **chưa bật**)

Dùng thử miễn phí 7 ngày kể từ lúc tạo, sau đó 50.000đ một lần cho cả thiệp và slide. Trong lúc thử, thiệp và slide có dòng "Bản dùng thử",
chưa tải được video. Hết 7 ngày khách không mở được, dữ liệu vẫn giữ; trả tiền là mở lại ngay, đến 30 ngày sau ngày cưới.
**Thiệp tạo trước lúc bật được miễn phí luôn.**

- Trả tiền: trang quản lý hiện mã VietQR (`src/site/Pay.tsx`, `vietqr.ts`) có sẵn số tiền và mã thiệp `TC` + 8 số. Tiền vào tài khoản ngân hàng,
  SePay gọi `POST /api/pay`, hàm `free_paid` khớp mã và đủ tiền thì mở thiệp. Trả thiếu thì cộng dồn. Chỉ lưu mã thiệp và số tiền,
  chuyển khoản không có mã thì bỏ qua.
- Khách ghi sai nội dung hoặc trả tiền mặt: trang admin → **Khách tự làm** → **Đã trả tiền**.
- MoMo: không có cách chính thức để đọc ví cá nhân, nên không nối ví. Khách quét mã VietQR bằng app MoMo.

Bật, theo đúng thứ tự:

1. Chuyển Vercel sang gói được phép kinh doanh (gói Hobby cấm).
2. Chạy lại `free.sql`, rồi điền dòng duy nhất của bảng `free_plan`: `bank`, `bin`, `account`, `holder`, `hook_hash` (`free_hash` của khóa SePay).
3. SePay → Webhooks: địa chỉ `https://thiepcuoinhatee.vercel.app/api/pay`, xác thực kiểu API Key.
4. Đổi `PAID` thành `true` trong `src/plan.ts` rồi deploy, để trang ghi rõ giá.
5. `update free_plan set starts_at = now();` rồi trả thử một thiệp bằng tiền thật.

Tắt: `starts_at = null` là mọi thiệp mở lại ngay, và đổi `PAID` về `false`. Đổi giá thì sửa cả `free_plan` lẫn `src/plan.ts`.

## Chạy trên máy

```
cd web
npm install
# tạo web/.env.local, giá trị giống admin/.env.local:
#   VITE_SUPABASE_URL=...
#   VITE_SUPABASE_ANON_KEY=...
npm run dev
```

## Đưa lên mạng lần đầu

1. Supabase → SQL Editor → dán và chạy `my-wed/supabase/free.sql`.
2. Vercel → **Add New → Project** → repo `my-study` → **Root Directory** `web`.
3. Thêm hai biến `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` → **Deploy**.
