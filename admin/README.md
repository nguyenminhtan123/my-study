# Admin thiệp cưới

Web quản lý thiệp (chỉ chủ shop dùng): đăng nhập, tạo/sửa thiệp, tải ảnh, tạo link theo tên khách mời,
xem xác nhận tham dự và lời chúc, xuất Excel cho cô dâu chú rể.

## Chạy trên máy
```
cd admin
npm install
# tạo admin/.env.local (giống my-wed/.env.local):
#   VITE_SUPABASE_URL=https://xxxx.supabase.co
#   VITE_SUPABASE_ANON_KEY=eyJ...
npm run dev
```

## Deploy lên Vercel

Đã deploy: **https://thiep-cuoi-admin.vercel.app** (project `thiep-cuoi-admin`, Root Directory `admin`).
`.vercelignore` ở gốc repo giới hạn file gửi lên (chỉ `admin/` và ảnh thumbnail mẫu).

Cách tạo lại từ đầu:
1. vercel.com → **Add New → Project** → chọn repo `my-study`.
2. **Root Directory**: `admin` (Framework tự nhận là Vite).
3. **Environment Variables**: thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (lấy trong `my-wed/.env.local`).
4. **Deploy**. Mỗi lần push lên `main` Vercel tự deploy lại.

Đăng nhập bằng tài khoản admin trong Supabase (Authentication → Users). Muốn thêm người quản lý:
tạo user rồi chạy `insert into public.admins (user_id) select id from auth.users where email = '...';`

## Slide cưới (video)

Nút **Slide cưới** ở danh sách thiệp (và link "Slide cưới (video)" ở trang sửa thiệp) mở trang `#/slide/<mã>`:
dựng video chạy ảnh dâu rể theo đúng tông của mẫu thiệp (màu, font, giấy, hoạ tiết của mẫu đó), xem thử ngay trên
trang rồi xuất file MP4 về máy.

- Bố cục như sách ảnh cưới in, trên mảng màu tươi của mẫu: trang mở đầu (tên, ngày, ảnh đầu), rồi xen kẽ trang hai ảnh lệch
  cỡ, trang ba ảnh sát nhau, ảnh ngang tràn màn hình, cuối là trang "Cảm ơn". Ít ảnh thì chạy thêm vòng nữa, xếp cạnh ảnh khác, cho đủ 90 giây. Ảnh mở dần từng lớp, trang sau
  trượt lên trang trước. Ảnh cuối danh sách nằm ở trang "Cảm ơn"; ảnh tối tự được nâng sáng.
- Khổ ngang 16:9 (1920×1080, chiếu màn hình tiệc cưới) hoặc dọc 9:16 (1080×1920, điện thoại, story); 4–8 giây mỗi trang;
  chọn, bỏ, đổi thứ tự ảnh; sửa chữ trên slide.
- Nhạc: bài hát riêng của thiệp (nếu thiệp dùng bài tải lên), hoặc chọn file nhạc trên máy (không lưu lên máy chủ),
  hoặc không nhạc. Nhạc tự lặp nếu ngắn, nhỏ dần ở đầu và cuối.
- Video được vẽ và mã hoá ngay trong trình duyệt (WebCodecs + `mp4-muxer`), nhanh hơn thời gian thật: cần **Chrome
  hoặc Edge bản mới trên máy tính**. Trên Windows/Mac nhạc lưu dạng AAC; trình duyệt không có bộ mã AAC thì dùng Opus
  (trang sẽ báo).
- Giao diện slide của từng mẫu nằm ở `src/slide/themes.ts` (thêm mẫu mới thì thêm một dòng ở đây; thiếu thì dùng
  giao diện của Mẫu 1); `panel` là màu tươi của mảng màu, luôn tông ấm. Hình trang trí lấy từ `my-wed/src/static`, `.vercelignore` cho các thư mục đó lên Vercel.

Ảnh mẫu thiệp (thumbnail) được đọc từ `my-wed/src/static/thumbs`; danh sách mẫu và các ô ảnh của
từng mẫu nằm ở `src/catalog.ts` (thêm mẫu mới thì cập nhật file này).
