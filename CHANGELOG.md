# Nhật ký thay đổi

## App điện thoại, 26/12/2026

- App Android và iOS trong `mobile/`, dùng chung tài khoản và dữ liệu với web: chơi đơn, thử thách ngày, sinh tồn, đấu 1v1, giải đấu, bạn bè, nhiệm vụ, hồ sơ, cài đặt.
- Máy chủ nhận đăng nhập bằng token cho app. Web vẫn dùng cookie như cũ.
- Thêm `AGENTS.md`: quy tắc cho AI khi làm việc trong dự án.

## Giao diện 2.0, 26/12/2026

Chỉ đổi phần giao diện. API, database và luật tính điểm giữ nguyên.

- Bộ màu, chữ, khối, nút, tab, hộp thoại và ô nhập dựng lại trên một hệ thống chung trong `globals.css`. Chữ tiêu đề dùng Saira Condensed.
- Thanh điều hướng mới: vạch sáng trượt theo trang, thẻ người chơi có vòng XP, cấp và huy hiệu hạng. Điện thoại có nút Chơi ở giữa thanh dưới.
- Trang chủ mở đầu bằng bộ não 3D viết thẳng bằng WebGL2, không thêm thư viện. Máy chậm, máy không có WebGL2 và người chọn giảm chuyển động thấy hình tĩnh.
- Sáu thẻ chế độ, mỗi thẻ có tranh minh họa, màu và phần thưởng riêng.
- Màn chơi có đồng hồ lớn ở giữa, ánh sáng viền theo đúng sai, chữ báo chuỗi câu đúng. Trận 1v1 có màn đối đầu chia đôi.
- Trang kết quả có thanh XP và thanh điểm hạng chạy từ mốc trước trận.
- Mười sáu ảnh đại diện vẽ bằng SVG thay cho emoji, huy hiệu sáu bậc hạng và khung avatar mới.
- Nhánh giải đấu có đường nối giữa các vòng.
- Trạng thái trực tuyến của bạn bè cập nhật mỗi 10 giây thay vì 30 giây, nên nút "Mời đấu" mở sớm hơn.

## 0.4.0, 26/12/2026

- Bấm bắt đầu nhiều lần cùng lúc chỉ mở một ván.
- Nối lại mạng sau khi trận đã xong thì mở luôn kết quả; trận bị hủy thì có thông báo.
- Người rớt mạng đúng lúc vào phòng bị xử vắng mặt, đối thủ không phải đấu một mình.
- Danh sách giải đấu: giải sắp mở lên trước, giải đã hủy chỉ hiện với quản trị viên và người từng đăng ký.
- Tổng quan ẩn các khối số liệu khi người chơi chưa có ván nào.
- Cập nhật ba câu Kiến thức: Vịnh Hạ Long, độ cao Fansipan, ảnh hố đen. Migration `knowledge_facts` không đổi đáp án đúng.
- Sửa lời chín câu mua hàng: "một gói", "một quyển" thay cho "một cái". Migration `question_wording` chỉ đổi chữ.
- Thêm test quét mọi API để bảo đảm không đường dẫn nào quên phân quyền.
- Tải sẵn trang trận đấu để vào trận ngay cả khi mạng chậm.
- Bảng xếp hạng riêng giữa bạn bè. Người bằng điểm được xếp đồng hạng.
- Hai người mời đấu nhau cùng lúc không còn bị kẹt mỗi người một phòng.
- Tổng quan mới: khung avatar theo hạng, thanh XP chạy từ mốc cũ, thống kê bảy ngày so với tuần trước, tủ thành tựu, hoạt động bạn bè, bảng dẫn đầu tự cập nhật mỗi 15 giây.
- Thêm bạn bè: mời, chấp nhận, xem trạng thái trực tuyến, mời đấu.
- Thêm trang Sinh tồn. Mỗi chế độ có luật chơi, độ khó và phần thưởng riêng.
- Thêm chủ đề Trí nhớ và các dạng giải mã, loại trừ, ma trận. Ngân hàng từ 1.020 lên 1.203 câu.
- Thêm sáu khung avatar, năm khung mở bằng thành tích, và sáu ảnh đại diện.
- Thêm chuyển động bằng Motion, hạt sáng nền, hiệu ứng huy hiệu và mở thành tựu. Tắt khi người dùng chọn giảm chuyển động.
- Trang quản trị có mục cần xem lại về gian lận và ô số giây ghi nhớ.
- Migration mới: `friends_frames_memory`, chỉ thêm một bảng và hai cột.

## 0.3.0, 26/12/2026

- Thiết kế lại toàn bộ giao diện: tổng quan tám phần, màn chơi, trận 1v1, kết quả, xếp hạng và các trang còn lại.
- Tăng từ 302 lên 1.020 câu hỏi, tránh lặp dạng câu trong một ván.
- Thêm luyện tập với máy, vào lại ván dở, chuông thông báo, biểu đồ phong độ.
- Thử thách ngày bỏ dở được chốt điểm vào đúng ngày đã chơi.
- Thêm đấu lại sau trận phòng riêng và trận với máy, đấu với máy ngay từ màn chờ tìm trận.
- Thêm xóa tài khoản và cấp lại mật khẩu qua quản trị viên.
- Thêm test giao diện bằng Playwright, kiểm tra trợ năng bằng axe và GitHub Actions.
- Thêm Content-Security-Policy cho khung nhúng, biểu mẫu và thẻ base.
- Migration mới: `practice`, chỉ thêm một giá trị cho loại trận.

## 0.2.0, 26/12/2026

- Thêm nhiệm vụ ngày và tuần, mùa giải theo tháng, giải đấu loại trực tiếp.
- Thêm báo lỗi câu hỏi, trang theo dõi hệ thống, nhật ký thao tác quản trị.
- Tăng từ 120 lên 302 câu hỏi.
- Thêm âm thanh (tắt được), pháo giấy khi thắng, nút tìm trận mới ngay ở trang kết quả.
- Vá lỗ hổng né giới hạn đăng nhập.
- Migration mới: `competition_and_moderation`, chỉ thêm bảng, cột và chỉ mục.

## 0.1.0, 26/12/2026

- Bản đầu: chơi đơn, thử thách ngày, sinh tồn, đấu 1v1, xếp hạng, thành tựu, quản trị.
