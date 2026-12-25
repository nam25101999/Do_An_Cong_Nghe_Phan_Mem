# Tình trạng dự án

Cập nhật: 26/12/2026.

## Chạy được

| Phần | Tình trạng |
| --- | --- |
| Đăng ký, đăng nhập, hồ sơ, cài đặt, xóa tài khoản | Xong |
| Quên mật khẩu | Quản trị viên cấp mật khẩu tạm |
| Chơi đơn, thử thách ngày, sinh tồn | Xong |
| Đấu 1v1: ghép trận, phòng mã, mất kết nối, hết giờ, bỏ cuộc | Xong |
| Luyện tập với máy, đấu lại, vào lại ván dở | Xong |
| Giao diện mới cho mọi trang, từ 320 px đến màn hình lớn | Xong |
| XP, cấp độ, bậc hạng, 18 thành tựu, chuỗi ngày | Xong |
| Nhiệm vụ ngày và tuần, mùa giải theo tháng | Xong |
| Giải đấu loại trực tiếp 4, 8, 16 người | Xong |
| Bảng xếp hạng tuần, mùa, toàn cầu, điểm hạng | Xong |
| Quản trị: thống kê, câu hỏi, báo lỗi, chủ đề, người chơi, giải đấu, hệ thống | Xong |
| Bạn bè, hoạt động, mời đấu | Xong |
| Khung avatar mở bằng thành tích | Xong |
| Dấu hiệu gian lận cho quản trị viên xem lại | Xong, không tự khóa ai |
| Ngân hàng câu hỏi | 1.203 câu, sáu chủ đề, gồm câu viết tay và câu sinh theo công thức |

## Chưa có

- Tự đặt lại mật khẩu và xác minh email (cần dịch vụ gửi email).
- Chạy nhiều máy chủ song song cho phần đấu 1v1.
- Chặn hai tài khoản cố ý thua nhau để cày điểm hạng. Việc này đổi cách tính điểm nên đang chờ quyết định.

## Kiểm thử

| Bộ test | Số test | Chạy bằng |
| --- | --- | --- |
| Máy chủ | 55 | `npm test` |
| Giao diện trên Chrome | 29 | `npm run e2e` |

GitHub Actions chạy cả hai bộ ở mỗi lần đẩy lên `main`.
