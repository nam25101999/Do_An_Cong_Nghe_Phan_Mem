# Lỗi

## Còn tồn tại

- Khởi động lại máy chủ thì trận 1v1 đang đấu bị hủy, không tính điểm.
- Giới hạn theo IP có thể bị né nếu proxy ngoài cùng không ghi đè `X-Forwarded-For`. Đăng nhập, đổi mật khẩu và đăng ký có thêm giới hạn riêng không dựa vào IP.
- Ai cũng có thể cố ý nhập sai để khóa tạm đăng nhập của một email trong tối đa 10 phút. Phiên đang đăng nhập không bị ảnh hưởng.

## Đã sửa

- Đổi `X-Forwarded-For` ở mỗi yêu cầu thì đoán mật khẩu không bị giới hạn.
- Trận bị hủy vẫn ghi là đang diễn ra trong database.
- `nest start --watch` bị sập trên Windows với Node 24, đã đổi sang `tsc --watch` và `node --watch`.
- Câu sinh tự động trùng đề với câu viết tay.
- Thanh cuộn dọc thừa ở các tab quản trị.
