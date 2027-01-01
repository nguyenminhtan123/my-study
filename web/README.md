# Web tự làm thiệp cưới miễn phí

Trang public: khách chọn một trong các mẫu của `my-wed`, điền thông tin, thêm ảnh, xem trước rồi nhận link gửi
khách mời. Không cần đăng nhập.

- Mẫu thiệp **không chép sang đây**: `vite.config.ts` đọc thẳng `my-wed/src`. Sửa mẫu ở `my-wed` là web có theo.
  Danh sách mẫu và các ô ảnh lấy từ `admin/src/catalog.ts`; thêm mẫu mới vào đó là hiện trên web.
- Xem thử nhanh (`src/site/Quick.tsx`, `/try/t33`): trang chủ chỉ hỏi tên hai bạn và ảnh, bấm là thấy cả thiệp lẫn slide, đổi mẫu
  tại chỗ, tạo link luôn. Thiệp ở đây tự mở (`?nhanh=1`, danh sách `OPENERS` trong `src/card/main.tsx`: mẫu mới có màn mở đầu phải chạm
  thì thêm vào). Biểu mẫu đủ mục ở `/create/t33` (mục không bắt buộc gập lại). Ba nơi dùng chung một bản nháp (`src/site/draft.ts`).
  Máy tính (từ 960px, `useWide`) có bố cục riêng, không phải bản điện thoại kéo giãn: xem thử có slide lớn cạnh thiệp, trang
  thiệp và biểu mẫu có thiệp thật đứng cạnh, bảng thanh toán là cửa sổ nổi. Sửa giao diện thì xem cả hai: 390 và 1366.
- Bản nháp (cả ảnh) nằm trên máy của khách cho tới khi bấm "Tạo thiệp".
- Mỗi thiệp có hai link: `/t/<mã>` cho khách mời (thêm `?guest=<tên>` để ghi tên; dạng cũ `/?thiep=<mã>` và `?khach=` vẫn mở được) và `/manage/<mã>#<khóa>` để cô
  dâu chú rể sửa, đọc lời chúc, tải danh sách, xóa thiệp. Mở lại từ thiết bị khác: xem
  "Tài khoản" bên dưới.
- Không có mục nào bắt buộc: ô để trống dùng dữ liệu mẫu (`SAMPLE` trong `src/site/form.ts`, ảnh mẫu của mẫu thiệp), trang quản
  lý nhắc mục nào còn là mẫu. Riêng tài khoản mừng cưới không bao giờ có mẫu, để khách không chuyển nhầm tiền.
- `/slide/<mã>`: slide cưới làm từ chính thiệp đó (`src/slide/`), phát toàn màn hình có nhạc hoặc tải về MP4. Slide luôn ngang: màn hình ngang thì tràn hết, điện thoại cầm dọc và bản xem trước thì chiếu trên sân khấu tiệc cưới (`Stage.tsx`). Phần vẽ và màu
  theo mẫu dùng chung với trang admin (`admin/src/slide/`). `/slide/t33` là bản mẫu.
  Slide chiếu nền suốt tiệc: tên hai bạn hiện một lần lúc đầu, sau đó ảnh chạy vòng liên tục, mỗi vòng xếp cạnh ảnh khác. Trang
  "Cảm ơn" chỉ có trong video. Nút **Thêm ảnh, nhạc** nhận đến 200 ảnh và 50 bài nhạc (phát lần lượt, video cũng ghép đủ), chỉ lưu trên máy đang mở (`src/slide/mine.ts`, IndexedDB),
  không lên máy chủ; mở slide trên máy khác thì chỉ có ảnh của thiệp.
- Báo cáo: trang admin → **Báo cáo** (`free_report`): tiền chuyển khoản, thiệp trả tiền, lượt truy cập, truy cập mới theo ngày. "Mới" là
  trình duyệt mở trang lần đầu: `src/track.ts` chỉ ghi dấu `da-den` trong trình duyệt, không có mã nhận dạng.
- Đếm lượt truy cập: trang admin → **Báo cáo → Chi tiết truy cập** (trang, quốc gia, thiết bị, hệ điều hành, trình duyệt, nguồn). Web tự đếm:
  `src/track.ts` chỉ gửi loại trang (`/thiep`, `/slide`, `/tao/t33`, `/tao-xong/t33`, `/quan-ly`...), `api/hit.js` cộng dồn theo ngày vào bảng
  `free_visits`. Không cookie, không gửi mã thiệp, khóa hay tên khách. `/tao-xong/...` là số thiệp đã tạo.
- Tốc độ (mạng yếu, máy chủ xa):
  - `src/card/near.ts`: thiệp chỉ đợi ảnh của màn hình đầu rồi mở; ảnh phía dưới, nhạc, video tải sau.
  - `prerender.mjs` ghi sẵn vào `card.html` danh sách file từng mẫu cần để tải cùng lúc, và trái tim chờ hiện ngay khi chưa có script.
  - Trên Cloudflare, `/t/<mã>` gửi kèm luôn dữ liệu thiệp (`window.__card`), khách khỏi phải hỏi lại Supabase (đặt ở Sydney).
  - `src/site/thumbs/*.webp`: ảnh mẫu cho thư viện, tạo bằng `python3 thumbs.py`. **Thêm mẫu mới thì chạy lại.**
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
- Xem thiệp nào đang dùng, hủy hoặc mở lại bằng tay: trang admin → **Thiệp khách**.
- Chặn máy và AI vào trang tạo thiệp: `robots.txt`; `vercel.json` và `functions/` đẩy các bot tự xưng tên (GPTBot, ClaudeBot, curl...) khỏi `/try/`, `/create/`;
  trang báo dừng khi trình duyệt do chương trình điều khiển (`navigator.webdriver`); máy chủ từ chối tạo thiệp (`free_is_robot`). Trang chủ và
  trang mẫu vẫn mở cho Google. Bot cố giả làm người thật vẫn qua được, khi đó chỉ còn các giới hạn ở trên; cần chắc hơn thì gắn Cloudflare Turnstile.
- Thiệp tự đóng sau ngày cưới 30 ngày. Dữ liệu và ảnh của thiệp đã điền đủ vẫn còn trong Supabase.
- Gỡ một thiệp xấu: Supabase → Table Editor → `free_invitations` → đặt `hidden` = true, hoặc bấm **Hủy link** trong trang admin.

## Chuyển sang Cloudflare Pages (**đã chuyển link cũ 30/12/2026**)

29/12/2026: dự án `thiepcuoinhatee` đã có, https://thiepcuoinhatee.pages.dev, dùng chung dữ liệu với bản Vercel. Lấy mã từ nhánh
`claude/bold-feynman-r270kf`; còn phải đổi nhánh chính của dự án về `main`, khai báo địa chỉ mới trong Google Search Console và chuyển trang admin.
Dự án `thiep-cuoi-media` trong cùng tài khoản là kho ảnh của Zalo Mini App: **không xoá, không sửa**.
Trang vừa tạo xong có thể báo lỗi 522 trong vài phút đầu.

Gói miễn phí của Vercel cấm kinh doanh, nên trước khi thu tiền thì chuyển web sang Cloudflare. Mã nguồn chạy được trên cả hai:
Vercel đọc `vercel.json` và `api/`; Cloudflare đọc `functions/` (gọi lại chính các file trong `api/`), `public/_routes.json`, `public/_headers`.
Sửa quy tắc địa chỉ ở một bên thì sửa cả bên kia.

- Chạy thử trên máy: `CF_PAGES=1 npm run build && npx wrangler pages dev dist --compatibility-date 2026-12-01 -b VITE_SUPABASE_URL=... -b VITE_SUPABASE_ANON_KEY=...`
- Gói miễn phí: 100.000 lượt gọi `functions/` mỗi ngày (mở thiệp, slide, trang chủ, đếm lượt, nhạc); file tĩnh không giới hạn.
- Cloudflare Pages không có lịch chạy: thiệp bỏ hoang được dọn ở lượt truy cập đầu tiên trong ngày.
- Nhạc nằm ở `/nhac/` và đi qua `functions/` để trả từng phần (iPhone cần).

Các bước:

1. Chạy lại `free.sql` (thêm bảng đếm lượt).
2. Cloudflare → Workers & Pages → Pages, nối GitHub repo này: tên `thiepcuoinhatee`, thư mục gốc `web`, lệnh build `npm run build`, thư mục ra `dist`,
   biến `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22`. Phần Functions chọn "Fail open".
3. Thử hết trên địa chỉ mới bằng điện thoại thật (thiệp, slide, nhạc, tạo thiệp, khung xem trước trên Zalo) **trước khi** đụng tới địa chỉ cũ.
4. **(Đã làm 30/12/2026)** Đổi Root Directory của project Vercel sang `moved`, chuyển hướng tạm (307) để còn quay lại được: đổi về `web` rồi deploy lại, hoặc bấm Instant Rollback. Địa chỉ cũ tự chuyển mọi link sang địa chỉ mới, mang theo danh sách "Thiệp của bạn".
   Có trục trặc thì đổi lại `web` là về như cũ.
5. Đổi `SITE` trong `admin/src/catalog.ts`, khai báo địa chỉ mới trong Google Search Console, chuyển cả trang admin.

Không mang theo được: bản nháp và ảnh, nhạc khách thêm riêng vào slide, vì chúng nằm trong trình duyệt theo địa chỉ cũ.

## Thu phí (bật từ 30/12/2026)

Dùng thử miễn phí 7 ngày kể từ lúc tạo (cưới sớm hơn thì đến trước ngày cưới 1 ngày, ít nhất 2 giờ), sau đó 29.000đ một lần cho cả thiệp và slide. Trong lúc thử, khách mời mở
link gặp màn hình "Bản xem thử" trước (`src/card/gate.tsx`; máy của cô dâu chú rể thì không), máy chủ không đưa ra số tài khoản mừng cưới và không
nhận xác nhận tham dự (`free_get`, `free_rsvp`), chưa tải được video. Lý do: khách mời xem thiệp chủ yếu trong vài ngày đầu, nên nếu bản thử gửi
được bình thường thì 7 ngày là đủ dùng mà không cần trả tiền. Hết 7 ngày khách không mở được, dữ liệu vẫn giữ; trả tiền là mở lại ngay, đến 30 ngày sau ngày cưới.
**Thiệp tạo trước lúc bật được miễn phí luôn.**

- Trả tiền: trang quản lý hiện mã VietQR (`src/site/Pay.tsx`, `vietqr.ts`) có sẵn số tiền và mã thiệp `TC` + 8 số. Tiền vào tài khoản ngân hàng,
  SePay gọi `POST /api/pay`, hàm `free_paid` khớp mã và đủ tiền thì mở thiệp. Trả thiếu thì cộng dồn. Chỉ lưu mã thiệp và số tiền,
  chuyển khoản không có mã thì bỏ qua.
- Khách ghi sai mã `TC`: trang admin → **Tiền** → **Gán vào thiệp** (`free_sort_payment`). Quên hẳn mã hoặc trả tiền mặt: **Thiệp khách** → tìm tên → **Thêm** → **Đã trả tiền**.
- Thiệp đã trả tiền chỉ sửa được lỗi tên, không đổi cả hai tên sang cặp khác (`couple`, `free_save`). Slide mẫu không tải được video; phóng to
  slide ở trang xem thử có dòng "Bản xem thử".
- **Tài khoản** (`site/Account.tsx`, `free_account`, `free_login`): chỉ hỏi ở bước thanh toán, bằng số điện thoại và mật khẩu, không gửi OTP
  (tốn phí). Trang Đăng nhập (`/login`) cấp một khóa quản lý mới cho thiết bị đó, rồi
  mở **Thiệp của tôi** (`/my-cards`, `site/Mine.tsx`; chưa có thiệp thì trống). Sai 5 lần thì khóa 15 phút. Mật khẩu lưu dạng bcrypt;
  tài khoản tự xóa cùng thiệp cuối cùng.
- Quên mật khẩu: ô mật khẩu nhận cả mã chuyển khoản `TC` + 8 số của thiệp đã trả tiền (có trong lịch sử ngân hàng của khách).
- **Google, Zalo** (`api/social.js`, `free_social`): nút tròn chỉ hiện khi biến build `VITE_SOCIAL` có tên (`google`, `zalo` hoặc `google,zalo`).
  Biến trên Cloudflare Pages: `GOOGLE_ID`, `GOOGLE_SECRET`, `ZALO_ID`, `ZALO_SECRET`, `SOCIAL_KEY` (mã băm của khóa này nằm ở
  `free_plan.social_hash`). Địa chỉ quay về khai với Google/Zalo: `https://thiepcuoinhatee.pages.dev/api/vao/google` và `/api/vao/zalo`.
  Google không cho đăng nhập trong trình duyệt của Zalo, Facebook nên nút Google ẩn ở đó. Zalo chưa thử với ứng dụng thật.
- Đăng nhập Google/Zalo được giữ trong cookie `phien` (máy chủ ký bằng `SOCIAL_KEY`, trang không đọc được). Thiệp tạo trong lúc đó tự vào
  tài khoản (`POST /api/vao/giu`), nên lúc thanh toán không hỏi nữa. Đăng xuất chỉ gỡ khỏi máy những thiệp đã nằm trong tài khoản.
- Trong thời gian dùng thử, danh sách thiệp nằm trong trình duyệt và trong cookie do máy chủ đặt (`api/mine.js`), vì Safari xóa dữ liệu
  trang tự lưu sau 7 ngày không ghé.
- Khách quên mật khẩu hoặc mất link: trang admin → Thiệp khách → Thêm → **Đặt lại mật khẩu** hoặc **Cấp link quản lý**. Số điện thoại không
  được xác minh, nên cần chắc người hỏi đúng là chủ thiệp (nhắn từ chính số đó, hoặc có ảnh chuyển khoản).
- **Tài khoản nhận tiền, giá và khóa SePay bị khóa**: trang admin chỉ xem được, kể cả có mật khẩu admin cũng không đổi được (mất mật khẩu thì tiền không chảy đi nơi khác). Muốn đổi thì chạy `update free_plan ...` trong Supabase → SQL Editor.
- MoMo: không có cách chính thức để đọc ví cá nhân, nên không nối ví. Khách quét mã VietQR bằng app MoMo.

Bật, theo đúng thứ tự:

1. Chuyển sang Cloudflare xong (mục trên).
2. Chạy lại `free.sql`, rồi điền dòng duy nhất của bảng `free_plan`: `bank`, `bin`, `account`, `holder`, `hook_hash` (`free_hash` của khóa SePay).
3. SePay → Webhooks: địa chỉ `https://thiepcuoinhatee.pages.dev/api/pay`, xác thực kiểu API Key.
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

## Đường dẫn

Trang của web để tiếng Anh (`src/site/paths.ts`): `/try/t33`, `/create/t33`, `/manage/<mã>#<khóa>`, `/login`, `/my-cards`. Dạng cũ (`/?thu=`, `/?mau=`,
`/?sua=`, `/?vao=`, `#mau`...) tự chuyển sang, đừng bỏ: khách đã lưu và gửi đi. Trang từng mẫu giữ `/mau/<tên>` vì khách tìm Google bằng tiếng Việt.
`/api/vao/google` là địa chỉ đã khai với Google, đổi thì phải khai lại trước.

## Ảnh màn đầu

`src/first.json` ghi ảnh và phông chữ màn đầu của từng mẫu, để trình duyệt tải chúng trước và tải sẵn mẫu kế bên. Thêm mẫu hoặc đổi màn đầu: `npm run build`,
rồi `node scripts/first.mjs` (cần playwright), rồi build lại. Trong khung xem thử, ảnh thu nhỏ của mẫu che tới khi màn đầu đủ ảnh (`card-shown`),
và màn mở đầu chạy nhanh gấp đôi; thiệp thật không đổi.
