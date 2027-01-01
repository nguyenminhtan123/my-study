# Web thiệp mừng

https://thiepmungnhatee.pages.dev: chọn dịp, viết lời chúc, gửi link. Miễn phí, không đăng nhập. Không dùng file nào của thiệp cưới (`web/`, `my-wed/`, `admin/`).

Nhánh chính: `main-mung`, tách khỏi thiệp cưới (`main`).

- `/`: chọn dịp; `/<dịp>`: viết thiệp; `/<dịp>#<nội dung>`: người nhận mở thiệp.
- Tên và lời chúc nằm ngay trong link, sau dấu `#` (`src/letter.ts`): không lưu ở đâu, máy chủ không nhận được. Vì vậy thiệp không hết
  hạn, nhưng không sửa được sau khi gửi và chưa có ảnh riêng của khách. **Link đã gửi gắn với địa chỉ web**: đổi tên miền thì phải giữ tên cũ để chuyển hướng.
- Thêm một dịp: thêm một mục trong `src/occasions.ts`, tranh 3:4 (864×1152, dưới 110KB) vào `src/art/<dịp>.webp` rồi chạy `python3 small.py` (một phần ba trên để trống cho chữ) và ảnh
  ngang cho khung xem trước của Zalo vào `public/anh/<dịp>.jpg`. Trang và sitemap tự có theo.
- Một dịp có nhiều mẫu bìa (Tết có 3): thêm vào `looks` **ở cuối**, không đổi thứ tự hay xóa, vì link đã gửi nhớ số thứ tự của mẫu.
  Hai mẫu Tết có con dê và chữ "Đinh Mùi" chỉ hợp năm 2027.
- Bìa có kiểu chữ riêng (`kind`) chỉ tải đúng những chữ cái nó dùng: đổi chữ trên bìa thì chạy lại `python3 fonts.py`.
- Mỗi dịp 3 mẫu, mẫu nào cũng mở bằng một trò chơi nhỏ rồi mới tới lời chúc (`src/play/`). Không ai thua; không muốn chơi thì bấm "Xem lời chúc luôn".
  `games.ts` là 12 kiểu chơi, `themes.ts` là nội dung từng mẫu (tên theo `art` trong `occasions.ts`), `stage.ts` là phần chung (khung vẽ, pháo hoa, chữ bay).
  Hình: `play/art` (đồ vật đã tách nền), `play/bg` (nền, một tấm mỗi mẫu). Chỉ tải khi mở đúng mẫu. Âm thanh do trình duyệt tự tạo, không dính bản quyền.
- Đổi tên dịp hoặc chữ bìa: chạy lại `python3 fonts.py`. Đổi ảnh bìa: `python3 small.py`.
- Lượt truy cập: trang admin → **Báo cáo**, các trang `/thiep-mung...`; số tổng ở đó cộng cả web này lẫn web thiệp cưới.
- Đổi tên miền: sửa `SITE` trong `prerender.mjs`.

## Chạy và deploy

`npm install && npm run dev`. Cloudflare Pages: project `thiepmungnhatee`, thư mục gốc `mung`, build `npm run build`, thư mục ra `dist`, biến
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (chỉ để đếm lượt), `NODE_VERSION=22`.

Project đã tắt tự deploy: đẩy lên `main-mung` không làm web đổi. Muốn cập nhật (khi chủ repo nói): Cloudflare → project → **Create deployment** từ nhánh
`main-mung`, hoặc gọi API `POST /pages/projects/thiepmungnhatee/deployments` với `branch=main-mung`.
