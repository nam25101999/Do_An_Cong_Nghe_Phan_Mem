# Cải tiến

## Đã làm

- **Chống dò mật khẩu**: 10 lần thử trong 10 phút cho mỗi tài khoản, không phụ thuộc IP.
- **Đổi mật khẩu** ngắt luôn các kết nối thời gian thực mở bằng phiên cũ.
- **Thống kê quản trị** dùng bộ nhớ đệm 30 giây. Trước đó mất 519 ms với 400.000 lượt trả lời.
- **Tốc độ**: đo bản production với 20.000 người chơi và 400.000 lượt trả lời, các API của người chơi có trung vị từ 5 đến 12 ms (một người gọi lần lượt, chưa phải đo tải đồng thời).
- **Ít lặp câu hỏi**: tránh 200 câu gần nhất thay vì 40.
- **Câu hỏi đang dùng** được giữ trong bộ nhớ, không đọc lại 1.020 câu mỗi lần mở ván. Quản trị sửa câu thì xóa ngay.
- **Trang quản trị** liệt kê câu có tỉ lệ đúng lệch xa độ khó đang ghi.
- **Chuyển động** chỉ dùng CSS, không thêm thư viện, và tắt khi người dùng chọn giảm chuyển động.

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
