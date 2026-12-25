# Cải tiến

## Đã làm

- **Chống dò mật khẩu**: 10 lần thử trong 10 phút cho mỗi tài khoản, không phụ thuộc IP.
- **Đổi mật khẩu** ngắt luôn các kết nối thời gian thực mở bằng phiên cũ.
- **Thống kê quản trị** dùng bộ nhớ đệm 30 giây. Trước đó mất 519 ms với 400.000 lượt trả lời.
- **Tốc độ**: đo bản production với 20.000 người chơi và 400.000 lượt trả lời, các API của người chơi có trung vị từ 5 đến 12 ms (một người gọi lần lượt, chưa phải đo tải đồng thời).
- **Ít lặp câu hỏi**: tránh 200 câu gần nhất thay vì 40.

## Có thể làm tiếp

- Đo tải nhiều người chơi cùng lúc.
- Gợi ý câu cần cân lại độ khó dựa trên tỉ lệ đúng.
