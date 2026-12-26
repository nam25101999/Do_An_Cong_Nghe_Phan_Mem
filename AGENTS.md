# Quy tắc cho AI làm việc trong dự án Brain Arena

Đọc hết tệp này trước khi sửa mã. `README.md` nói cách chạy, `PROJECT_STATUS.md` nói phần nào xong, `BUGS.md` nói lỗi đã biết.

## Bản đồ

| Thư mục | Là gì | Ghi chú |
| --- | --- | --- |
| `backend/` | NestJS, Prisma, PostgreSQL, Socket.IO | Nơi duy nhất chấm điểm, đo giờ và giữ luật chơi |
| `frontend/` | Web Next.js | Đọc thêm `frontend/AGENTS.md` nếu có: bản Next này khác bản bạn quen |
| `mobile/` | App Android và iOS, Expo và React Native | Gói riêng, có `package-lock.json` riêng, không nằm trong npm workspaces |
| `e2e/` | Playwright cho web | Tự dựng bản production với database riêng |

## Cách làm việc

1. Đọc mã liên quan trước, làm theo cách mã xung quanh đang làm. Tìm thành phần có sẵn trước khi viết mới.
2. Chỉ sửa phần được yêu cầu. Thấy lỗi khác thì ghi vào `BUGS.md` hoặc báo lại, không sửa lan.
3. `git status` có thể đang có thay đổi chưa commit của người khác. Không hoàn tác, không ghi đè, không gộp vào commit của mình.
4. Không commit, không push, không cài thêm thư viện lớn khi chưa được đồng ý.
5. Xong việc thì chạy phần kiểm tra ở dưới và báo đúng kết quả. Test hỏng thì nói là hỏng; chưa chạy thì nói chưa chạy.
6. Thay đổi người chơi thấy được thì thêm vào `CHANGELOG.md`.

## Luật không được phá

- **Không gửi đáp án sớm.** `correctChoice` và `explanation` chỉ rời máy chủ sau khi người chơi đã trả lời hoặc hết giờ.
- **Không tin máy người chơi.** Điểm, thời gian, XP và điểm hạng do máy chủ tính. Đồng hồ ở web và app chỉ để hiển thị.
- **API mặc định cần đăng nhập.** Chỗ công khai ghi rõ `@Public()`, chỗ quản trị ghi `@AdminOnly()`. Thêm API công khai thì cập nhật danh sách trong `backend/tests/game.test.ts`.
- **Mọi dữ liệu vào đi qua zod.** Lỗi trả về bằng tiếng Việt, người chơi đọc hiểu được.
- **Phiên đăng nhập:** web dùng cookie httpOnly, app gửi `x-client: mobile` lúc đăng nhập rồi dùng `Authorization: Bearer`. Không bao giờ trả token cho web. Token trong app chỉ nằm ở `expo-secure-store`.
- **Bí mật** nằm trong `.env`, không vào git, không vào mã app. Biến `EXPO_PUBLIC_*` và `NEXT_PUBLIC_*` ai cũng đọc được.
- Sửa `schema.prisma` thì tạo migration mới. Không sửa migration cũ, không xóa dữ liệu trong database dev.

## Viết mã

- TypeScript chặt, không dùng `any` (trừ test backend), không tắt luật lint cho qua.
- Viết gọn như mã hiện có. Chú thích bằng tiếng Việt và chỉ nói lý do, không kể lại mã.
- Dữ liệu từ máy chủ đi qua TanStack Query với khóa có sẵn trong `lib/queries.ts`. Không chép vào `useState`.
- Mọi màn hình có đủ bốn trạng thái: đang tải, lỗi kèm nút thử lại, trống, có dữ liệu.

## Chữ trên giao diện

- Tiếng Việt có dấu, xưng "bạn", câu ngắn, viết hoa chữ đầu câu. Tên gọi giống nhau giữa web và app: "Chơi đơn", "Thử thách ngày", "Sinh tồn", "Đấu hạng", "Điểm hạng".
- Thông báo lỗi nói chuyện gì xảy ra và làm gì tiếp theo. Không đưa mã lỗi cho người chơi.

## Riêng cho `mobile/`

- Cấu trúc giống `frontend/src`: `app/` cho trang, `components/` cho thành phần, `components/ui/` cho khối cơ bản, `lib/` cho API, kiểu dữ liệu, truy vấn và đấu trường. Đường dẫn trang trùng với web, ví dụ `/arena/match`, `/profile/[username]`.
- Kiểu dữ liệu lấy thẳng từ `frontend/src/lib/types.ts` bằng `export type`. Đổi API thì sửa ở đó, cả web lẫn app cùng báo lỗi kiểu.
- Từ `frontend` chỉ được lấy kiểu, không lấy mã chạy. Hằng số và hàm định dạng chép lại trong `mobile/src/lib`, sửa bên này thì sửa bên kia.
- Màu, chữ và khoảng cách lấy từ `lib/theme.ts`. Không viết mã màu trong trang.
- Chữ luôn dùng thành phần `Text` trong `components/ui/text.tsx`, vì React Native không tự kế thừa phông.
- Vùng chạm cao ít nhất 44. Nút chỉ có biểu tượng phải có `accessibilityLabel`.
- Thêm thư viện native bằng `npx expo install`, không dùng `npm install`, để đúng phiên bản Expo.
- Trang quản trị chỉ có trên web.

## Kiểm tra trước khi báo xong

| Sửa ở | Chạy |
| --- | --- |
| Bất kỳ | `npm run lint` |
| `backend/` | `npm run typecheck -w backend` và `npm test` (cần `npm run db:up`) |
| `frontend/` | `npm run typecheck -w frontend` và `npm run e2e` |
| `mobile/` | Trong `mobile/`: `npm run typecheck`, `npm run check`, `npm run bundle` |

## Mẫu lời nhắc

Khi giao việc cho AI, điền theo mẫu này để đỡ phải hỏi lại:

```text
Mục tiêu: <người chơi làm được gì sau khi xong>
Phạm vi: <backend | frontend | mobile>, <trang hoặc tệp liên quan>
Giữ nguyên: <phần không được đổi>
Xong khi: <điều kiện kiểm tra được>
```
