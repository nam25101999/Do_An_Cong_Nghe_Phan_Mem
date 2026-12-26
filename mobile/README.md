# Brain Arena trên điện thoại

App Android và iOS viết bằng Expo SDK 58 và React Native, dùng chung máy chủ, tài khoản và dữ liệu với bản web. Cấu trúc thư mục giống `frontend/src`.

## Có gì

Đăng ký, đăng nhập, chơi đơn, thử thách ngày, sinh tồn, đấu hạng, phòng riêng, luyện tập với máy, giải đấu, bạn bè, nhiệm vụ, thành tựu, bảng xếp hạng, hồ sơ, cài đặt, xóa tài khoản. Trang quản trị chỉ có trên web.

## Chạy thử trên điện thoại

1. Ở thư mục gốc, chạy máy chủ và web: `npm run dev`. App gọi máy chủ qua cổng 5173 của máy tính.
2. Cài **Expo Go** (bản hỗ trợ SDK 58) trên điện thoại, nối cùng mạng Wi-Fi với máy tính.
3. Chạy app rồi quét mã QR:

```bash
cd mobile
npm install
npm start
```

Không kết nối được thì kiểm tra tường lửa Windows có cho phép cổng 5173 và 8081 trong mạng riêng không.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run typecheck` | Kiểm tra kiểu dữ liệu |
| `npm run check` | Kiểm tra phiên bản thư viện khớp với Expo |
| `npm run bundle` | Đóng gói mã cho Android và iOS vào `dist/`, để chắc là app biên dịch được |

## Phát hành

Đặt `EXPO_PUBLIC_SERVER_URL` thành địa chỉ https của trang web (xem `.env.example`) rồi đóng gói bằng EAS Build. Bản phát hành cho Android và iOS chặn địa chỉ http. Mã định danh `vn.brainarena.app` trong `app.json` không đổi được sau khi đã lên cửa hàng, nên chọn lại trước lần phát hành đầu nếu cần.
