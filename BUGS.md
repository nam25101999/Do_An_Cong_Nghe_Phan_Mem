# Lỗi

## Còn tồn tại

- Test "câu trí nhớ: hình bị giấu đúng lúc" thỉnh thoảng hỏng khi máy đang bận, vì đòi trả lời xong dưới 500 ms.
- Khởi động lại máy chủ thì trận 1v1 đang đấu bị hủy, không tính điểm.
- Giới hạn theo IP có thể bị né nếu proxy ngoài cùng không ghi đè `X-Forwarded-For`. Đăng nhập, đổi mật khẩu và đăng ký có thêm giới hạn riêng không dựa vào IP.
- Ai cũng có thể cố ý nhập sai để khóa tạm đăng nhập của một email trong tối đa 10 phút. Phiên đang đăng nhập không bị ảnh hưởng.
- `npm audit` báo 4 lỗ hổng mức cao trong công cụ dòng lệnh Prisma 7 (`effect`, `mysql2`). Phần này không chạy khi phục vụ người chơi và dự án không dùng MySQL. Bản vá nằm ở Prisma 8, là thay đổi lớn.
- Trên máy phát triển Windows với Node 24.15.0, `next start` đôi khi tự sập với mã 3221226505 (0xC0000409) trong lúc chạy `npm run e2e`, làm các test sau đó không kết nối được. Đây là lỗi ở tầng mã máy của tiến trình Node, chưa rõ nguyên nhân. Chưa thấy trên GitHub Actions (Linux). Gặp khi chạy 6 luồng test làm máy quá tải, nên đã giảm còn 4 luồng. Nếu còn gặp thì thử nâng Node lên bản 24 mới hơn.

## Đã sửa

- Quản trị viên mở giải lúc danh sách còn đang tải thì giải mới không hiện ra cho tới khi tải lại trang.
- Giao diện 2.0 làm máy không có card đồ họa chạy nặng: vòng nét đứt quanh bộ não và hạt sáng bị vẽ lại liên tục.
- Nút "Mời đấu" bị khóa tới 30 giây dù bạn bè đã trực tuyến.
- Bấm bắt đầu nhiều lần cùng lúc tạo ra nhiều ván cùng chạy.
- Test câu trí nhớ thỉnh thoảng hỏng trên CI vì dùng danh sách câu còn trong bộ nhớ đệm.
- Trận kết thúc hoặc bị hủy trong lúc rớt mạng: người chơi bị đưa về trang Đấu trường mà không có lời giải thích.
- Rớt mạng đúng lúc vào phòng thì không bị tính là vắng mặt.
- Giải đã hủy chiếm hết trang Giải đấu, giải sắp mở lại xếp theo ngày xa nhất trước.
- Câu về ảnh hố đen có hai lựa chọn cùng chỉ thiên hà Tiên Nữ; câu Vịnh Hạ Long và Fansipan dùng thông tin cũ.
- Chín câu mua hàng ghi "3 gói bánh giá 4 nghìn đồng một cái".
- Trang trận đấu chỉ được tải khi trận đã mở, nên mạng chậm thì mất thời gian của câu đầu.
- Hai người bạn cùng bấm mời đấu thì cả hai không nhận lời được, vì ai cũng đang ở phòng của mình.
- Người bằng điểm thấy hạng của mình khác với hạng ghi trên bảng.
- Tỉ lệ đúng ở tổng quan và theo chủ đề tính cả ván chưa xong.
- Lời mời kết bạn từ người lạ làm đầy danh sách của người nhận.
- Trang đấu trường bị sập khi vào trận giải đấu hoặc trận với máy, do các trận này không có mã phòng.
- Trang tổng quan và trang quản trị tràn ngang trên điện thoại.
- Mở ván sinh tồn hoặc thử thách ngày rồi dừng ngay vẫn được tính ván, giữ chuỗi ngày và nhận thưởng nhiệm vụ.
- Thử thách ngày bỏ dở qua nửa đêm bị mất điểm.
- Đồng hồ đếm ngược chạy theo giờ máy người chơi và có thể kẹt ở 0.
- Nhật ký quản trị thiếu thao tác với chủ đề.
- Trận xếp hạng lưu đúng lúc chốt mùa giải bị ghi đè điểm hạng.
- Tab Hệ thống tràn ngang trên điện thoại khi nhật ký có chuỗi dài.
- Máy luyện tập suy nghĩ tới hơn 20 giây dù người chơi đã trả lời xong.
- Đổi `X-Forwarded-For` ở mỗi yêu cầu thì đoán mật khẩu không bị giới hạn.
- Trận bị hủy vẫn ghi là đang diễn ra trong database.
- `nest start --watch` bị sập trên Windows với Node 24, đã đổi sang `tsc --watch` và `node --watch`.
- Câu sinh tự động trùng đề với câu viết tay.
- Thanh cuộn dọc thừa ở các tab quản trị.
