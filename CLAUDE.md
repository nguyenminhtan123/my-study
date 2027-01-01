# my-study

Ứng dụng chính nằm ở `my-wed/` (Zalo Mini App thiệp cưới). Đọc `docs/PLAN.md` trước khi làm việc: đó là kế hoạch và các quyết định đã chốt (gallery mẫu thiệp, 24 mẫu, không hiển thị giá, không thanh toán trong app).

Quy ước bắt buộc:
- Giao tiếp với chủ repo bằng tiếng Việt.
- **Chỉ deploy khi chủ repo nói.**
- Không commit `.env` hay bất kỳ token nào; không đưa ảnh/thông tin khách vào repo này (public).
- Dựng mẫu mới từ ảnh thiết kế: dùng skill `new-template`.
- **Màu: luôn tông ấm, tươi, vui** (đỏ, hồng đào, hồng san hô, cam, vàng kem, nâu ấm). **Không bao giờ tông lạnh hay nhạt nhoà** (xám, trắng lạnh, tím, hồng tím bụi, xanh xám): ở Việt Nam nhìn như đồ tang, chủ repo đã nhắc rất nhiều lần. Ảnh AI có tông lạnh thì chỉnh ấm trước khi dùng. Mọi mockup, ảnh chụp mẫu, video: chạy `my-wed/scripts/design/palette.py` và phải "ĐẠT" trước khi gửi.
- Video TikTok cho mẫu (video + ảnh bìa + caption/hashtag): làm theo `docs/TIKTOK.md` (`my-wed/scripts/design/tiktok/make.sh`).
- **Nhánh này (`main-mung`) là nhánh chính của web thiệp mừng (`mung/`).** Thiệp cưới ở nhánh `main`: không gộp hai nhánh vào nhau, không sửa thiệp cưới ở đây.
- Với thiệp cưới: nhánh chính là `main`: làm việc, pull và deploy từ `main`. Không cần đồng bộ sang nhánh `claude/...` nữa.

Về `ZMP_TOKEN` trong `my-wed/.env` (chủ repo đã nói rõ):
- Đây là token **developer, cố định và vĩnh viễn** của chủ repo. Nó **không liên quan đến `zmp login`** và không hết hạn theo phiên.

Về `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (chủ repo đã nói rõ, **bắt buộc**):
- Bản build phải có đủ 2 biến này trong `my-wed/.env`, nếu thiếu thì thiệp thật và video lỗi trên prod. **Trước mỗi lần deploy, kiểm tra `.env` có đủ 2 dòng, có giá trị (không empty).**
- `.env` không nằm trong git, nên container mới hoặc `zmp login` có thể làm mất 2 dòng này. Nếu thiếu thì **dừng, không deploy**, hỏi chủ repo giá trị rồi thêm lại. Không ghi giá trị vào repo này (public).
