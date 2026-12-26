# Video TikTok cho từng mẫu

Quy trình chủ repo đã chốt. Mỗi mẫu cần 3 thứ: **video**, **ảnh bìa**, **caption kèm hashtag**.

## Làm một mẫu (một lệnh)

Chạy trong `my-wed`, dev server phải đang chạy (`zmp start -nF -P 3100`):

```
scripts/design/tiktok/make.sh <tNN> "<tên mẫu cho caption>" <thư mục ra> [nền] [intro ms] [holds json]
```

Ví dụ: `scripts/design/tiktok/make.sh t28 "mẫu đèn lồng Hội An" out/`

Mẫu có hiệu ứng cần xem lâu thì thêm thời gian dừng cho phần đó, ví dụ Mẫu 3 dừng ở vòng hoa quanh ngày cưới:
`scripts/design/tiktok/make.sh t32 "mẫu hoa hồng pastel" out/ "" 5000 '{".t32-when": 3800}'`

Mẫu 13 dừng ở lịch trình (đường cong vẽ dần, các mốc giờ hiện lần lượt) cho chạy xong:
`scripts/design/tiktok/make.sh t16 "mẫu oải hương" out/ src/static/t16-aisle.webp 7000 '{".t16-sec:has(.k-wind-wrap)": 4200}'`
Mẫu nào dùng lịch trình uốn lượn (`WindingTimeline`) cũng thêm mục dừng này.

Chủ repo muốn kéo chậm và dừng đúng từng phần: đặt `HOLD=1800 GLIDE=2000`. Phần nào dài hơn một màn hình thì tách nó thành nhiều section trong mẫu (như Mẫu 23), hoặc chỉ định điểm dừng bằng `SECTIONS`. Mẫu 1 (`t01`, cấu trúc cũ, không có `.t01-sec`):
`SECTIONS=".wd-hero, .wd-sheet > :nth-child(2) > .wd-photo, .wd-invite + .wd-reveal, .wd-destiny, .wd-destiny + .wd-reveal, .wd-sheet > :nth-child(4) > .wd-reveal, .wd-sheet > .wd-reveal" HIDE_GIFT=".wd-sheet > .wd-reveal-zoom" HOLD=1800 GLIDE=2000 scripts/design/tiktok/make.sh t01 "mẫu phong thư hồng" out/`

Mẫu 24 (`t36`) không cuộn mà bấm trái tim để sang trang: `tiktok-frames.mjs` tự nhận ra (nút `[data-pager-next]`) và bấm tim mỗi trang một lần thay vì cuộn; `intro` là thời gian dừng ở trang bìa, mỗi trang dừng `GLIDE + HOLD`:
`PREROLL=2.5 HOLD=1900 GLIDE=1300 scripts/design/tiktok/make.sh t36 "mẫu bảng ký tên" out/ "" 2500`

Lệnh trả về 3 file:
- `tNN-video.mp4`
- `tNN-cover.jpg`
- `tNN-caption.txt`

Python cần Pillow; đặt `PYTHON=` nếu dùng venv.

## Video (`phone.py`)

- **1 giây đầu:** nền đứng một mình, nét. Nền là một cảnh hợp với mẫu, ví dụ Mẫu 2 dùng video đồng hoa (`meadow-loop.mp4` trên Supabase), Mẫu 4 dùng `t31/aisle.webp`. Không có cảnh riêng thì dùng chính trang bìa của mẫu.
- **Sau đó:** điện thoại hiện dần (fade, không trượt). Cùng lúc nền mờ đi: ngả tối nếu nền tối, ngả kem ấm nếu nền sáng. Nền không được thành màu xám.
- **Phần giữa:**
  - Thiệp tràn hết màn hình như trong Zalo, không có thanh tiêu đề trắng, không có chữ Safari.
  - Trên cùng là thanh trạng thái và nút "••• ✕" của Zalo; hai thứ này tự đổi trắng hoặc đen theo màu nền thiệp.
  - Không có đoạn mở đầu của mẫu: video bắt đầu khi trang bìa đã hiện đủ.
  - Kéo **từng đoạn** (chế độ `sections` của `tiktok.mjs`), không kéo trôi liền một mạch.
  - Kết thúc giữ thêm ở lời cảm ơn.
- **Quay từng khung một** (`tiktok-frames.mjs`): trang chạy theo đồng hồ ảo, mỗi khung tua đúng 1/30 giây rồi chụp, nên video mượt dù máy chậm. Cách quay theo thời gian thật cũ (`tiktok.mjs`) bị rớt khung khi cuộn, video giật.
- **Vị trí điện thoại:** hạ đỉnh xuống khoảng 28 px và thu nhỏ, đáy giữ nguyên (`--dy`), để thanh tìm kiếm của TikTok không che.
- **Không có nhạc:** chủ repo tự gắn nhạc trend khi đăng.

## Video hướng dẫn tự tạo thiệp trên web

`my-wed/scripts/design/guide-web/make.sh <thư mục ra>`: quay trang web thật trong khung điện thoại (mẫu Nắng đồng hoa), có chữ từng bước, chấm bấm và phóng to chỗ cần nhìn. Theo luồng tạo nhanh: gõ tên và chọn ảnh ở trang chủ, xem thiệp và slide, đổi mẫu, điền thêm, tạo link. Trả về video và ảnh bìa. Cần dựng `web/` trước với `VITE_SUPABASE_URL=https://mock.supabase.co`. Kịch bản nằm trong `rec.mjs` (`scenes`). Không tạo thiệp thật, tên và link đều là ví dụ.

## Không được quay (TikTok gỡ vì "Thông tin cá nhân")

Nguyên tắc Cộng đồng TikTok coi **thông tin thanh toán nhạy cảm** và **địa chỉ nhà** là rủi ro cao, luôn gỡ, kể cả khi chỉ là dữ liệu mẫu. Video Mẫu 2 đầu tiên đã bị gỡ vì lý do này. Vì vậy `make.sh` ẩn:
- Hộp mừng cưới: số tài khoản, tên chủ tài khoản, mã QR.
- Mọi dòng địa chỉ.

Nếu tự quay bằng cách khác, nhớ đặt `TIKTOK_CSS` để ẩn các phần này.

## Ảnh bìa (`cover.py`)

- Kích thước 1080×1920. Lưới trang cá nhân chỉ hiện phần giữa tỉ lệ 3:4 (y từ 240 đến 1680), nên điện thoại phải nằm trọn trong vùng đó.
- **Không có chữ.**
- Khi đăng: chọn "Sửa ảnh bìa" rồi tải ảnh lên, không chọn khung hình trong video.

## Nội dung, từ khóa, quảng bá (ghi chú của chủ repo)

- **3 giây đầu:** thiệp mở ra ngay, có nhạc.
- **Nêu rõ điểm mạnh:** mẫu đẹp, QR mừng cưới, chỉ đường, giá, làm nhanh.
- **Luôn có tiếng:** nhạc trend hoặc giọng đọc.
- **Từ khóa chính "thiệp cưới online"** có mặt ở 5 chỗ: lời nói, chữ trên màn hình, caption, hashtag, tên kênh và bio.
- **Quảng bá:** nhắm Việt Nam, 22–35 tuổi, sở thích cưới hỏi. Chỉ chạy cho video đã có tỉ lệ xem hết tốt.

## Caption và hashtag

- Câu ngắn, giọng tự nhiên như người thật gõ, không văn quảng cáo, mở đầu bằng "thiệp cưới online". Ví dụ: "thiệp cưới online mẫu lễ đường hoa trắng".
- Hashtag:
  ```
  #thiepcuoionline #thiepcuoidientu #thiepcuoi #damcuoi
  ```
  Thêm `#aurafarming` cho video chỉ lướt thiệp, thêm `#xuhuong #viral` cho video chat.
- Trong bio, viết "Z0la" (số 0) thay cho "Zalo" để tránh bộ lọc của TikTok.
