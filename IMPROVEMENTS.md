# Cải tiến

## Đã làm

- **Chống dò mật khẩu**: 10 lần thử trong 10 phút cho mỗi tài khoản, không phụ thuộc IP.
- **Đổi mật khẩu** ngắt luôn các kết nối thời gian thực mở bằng phiên cũ.
- **Thống kê quản trị** dùng bộ nhớ đệm 30 giây. Trước đó mất 519 ms với 400.000 lượt trả lời.
- **Tốc độ**: đo bản production với 20.000 người chơi và 400.000 lượt trả lời, các API của người chơi có trung vị từ 5 đến 12 ms (một người gọi lần lượt, chưa phải đo tải đồng thời).
- **Ít lặp câu hỏi**: tránh 200 câu gần nhất thay vì 40.
- **Câu hỏi đang dùng** được giữ trong bộ nhớ, không đọc lại cả ngân hàng mỗi lần mở ván. Quản trị sửa câu thì xóa ngay.
- **Trang quản trị** liệt kê câu có tỉ lệ đúng lệch xa độ khó đang ghi.
- **Chuyển động** dùng CSS cho hiệu ứng lặp và Motion cho hiệu ứng vào trang, tắt khi người dùng chọn giảm chuyển động. Đo trên bản phát triển, luồng chính bận khoảng 4% ở tổng quan và dưới 0,5% ở trang đấu trường và sinh tồn (số đo của giao diện cũ). Giao diện 2.0 đo trên bản phát triển, Chrome không dùng card đồ họa, tổng CPU của trình duyệt khi trang đứng yên: khoảng 52% một nhân ở tổng quan, 14% ở đấu trường, 11% ở trang Chơi.

## Mười điểm yếu đã xử lý ở bản 0.4.0

1. Thống kê tuần tính cả ván chưa xong nên lệch với hồ sơ. Nay hai nơi đếm cùng một cách.
2. Tỉ lệ đúng theo chủ đề ở hồ sơ tính cả ván đã bỏ.
3. Người lạ có thể gửi lời mời để làm đầy danh sách bạn của người khác. Nay chỉ đếm bạn bè và lời mời mình gửi.
4. Quản trị viên không có cách nào phát hiện gian lận.
5. Chưa có câu hỏi luyện trí nhớ. Nhịp ghi nhớ do máy chủ giữ.
6. Đáp án của các dạng câu mới được một bộ giải viết riêng kiểm tra lại trong test.
7. Sinh tồn bắt đầu ngay khi bấm thẻ, người chơi không kịp đọc luật và mất ván chơi đơn đang dở.
8. Muốn đấu với bạn phải tự chép mã phòng gửi ra ngoài. Nay mời thẳng được.
9. Bảng câu hỏi nhận ra câu mới nhờ lời đề, nên hai câu trùng lời ở hai chủ đề sẽ dùng chung trạng thái.
10. Chưa có test nào so số liệu giữa hồ sơ, lịch sử, bảng xếp hạng và thống kê.

## Tốc độ các API của bản 0.4.0

Đo lần lượt trên bản production với 20.000 người chơi, 400.000 câu trả lời, 100.000 cặp bạn bè. Tài khoản đo có hơn 180 bạn bè.

| API | Trung vị |
| --- | --- |
| Danh sách bạn bè | 16 ms |
| Hoạt động bạn bè | 31 ms |
| Bảng xếp hạng bạn bè | 12 đến 17 ms |
| Thống kê 14 ngày | 8 ms |
| Dấu hiệu gian lận | 293 ms ở lần đầu, sau đó lấy từ bộ nhớ đệm |

## Đo tải

Bản production, một tiến trình, máy phát triển Windows, PostgreSQL trong Docker, máy tạo tải chạy cùng máy. Không yêu cầu nào lỗi.

| Kịch bản | Yêu cầu/giây | Trả lời một câu, trung vị | p95 |
| --- | --- | --- | --- |
| 200 người, mỗi giây một câu | 244 đến 315 | 470 đến 773 ms | 0,8 đến 1,2 giây |
| 600 người cùng vào trong 12 giây, rồi 5 đến 11 giây một câu | 214 đến 248 | 31 đến 769 ms | 2,4 đến 3,4 giây |

Database còn dư sức. Giới hạn là một nhân CPU của tiến trình Node.js, nên muốn nhanh hơn phải chạy nhiều tiến trình.

## Có thể làm tiếp

- Chạy nhiều tiến trình máy chủ, sau khi đưa trạng thái trận sang Redis.
- Gộp các API của trang tổng quan thành một để giảm tải lúc nhiều người cùng vào.
