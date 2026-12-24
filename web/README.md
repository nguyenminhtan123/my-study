# Web tự làm thiệp cưới miễn phí

Trang public: khách chọn một trong các mẫu của `my-wed`, điền thông tin, thêm ảnh, xem trước rồi nhận link gửi
khách mời. Không cần đăng nhập.

- Mẫu thiệp **không chép sang đây**: `vite.config.ts` đọc thẳng `my-wed/src`. Sửa mẫu ở `my-wed` là web có theo.
  Danh sách mẫu và các ô ảnh lấy từ `admin/src/catalog.ts`; thêm mẫu mới vào đó là hiện trên web.
- Bản nháp (cả ảnh) nằm trên máy của khách cho tới khi bấm "Tạo link thiệp".
- Mỗi thiệp có hai link: `/?thiep=<mã>` cho khách mời (thêm `&khach=<tên>` để ghi tên) và `/?sua=<mã>#<khóa>` để cô
  dâu chú rể sửa, đọc lời chúc, tải danh sách, xóa thiệp. Mất link quản lý thì không lấy lại được: máy chủ chỉ lưu
  mã băm của khóa.
- Mở trên máy tính thì thiệp nằm trong khung cỡ điện thoại.

## Dữ liệu

`my-wed/supabase/free.sql`: bảng `free_*` và kho ảnh `free`, tách hẳn khỏi thiệp của shop. Thiệp miễn phí **không mở
được trong Mini App**, vì ảnh do người lạ tải lên chưa ai kiểm duyệt.

- Giới hạn: 300 thiệp/ngày toàn trang, 15 thiệp/ngày mỗi địa chỉ mạng, 60 file ảnh/thiệp, 1000 lời đáp/thiệp
  (sửa số trong file SQL rồi chạy lại).
- Thiệp tự đóng sau ngày cưới 30 ngày. Dòng dữ liệu và ảnh vẫn còn trong Supabase, chưa có dọn tự động.
- Gỡ một thiệp xấu: Supabase → Table Editor → `free_invitations` → đặt `hidden` = true.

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
