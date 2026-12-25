# Brain Arena

Đấu trường trí tuệ trực tuyến bằng tiếng Việt: giải đố IQ, logic, toán, thị giác và kiến thức. Chơi một mình hoặc đấu 1v1 theo thời gian thực.

## Có gì

- **Chơi đơn**: 10 câu, chọn chủ đề và độ khó, có giải thích từng câu.
- **Thử thách ngày**: một đề chung cho mọi người, mỗi người một lượt, đổi đề lúc 0 giờ (giờ Việt Nam).
- **Sinh tồn**: ba mạng, câu hỏi khó dần.
- **Đấu 1v1**: ghép trận theo điểm hạng, hoặc tạo phòng và mời bạn bằng mã. Xử lý mất kết nối, hết giờ, bỏ cuộc.
- XP, cấp độ, bậc hạng Elo, thành tựu, chuỗi ngày, bảng xếp hạng tuần và toàn cầu.
- **Quản trị**: thống kê, câu hỏi, chủ đề, người chơi.

## Công nghệ

| Phần | Dùng |
| --- | --- |
| `frontend/` | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query |
| `backend/` | NestJS, Prisma, PostgreSQL, Socket.IO, Redis (bộ nhớ đệm, không bắt buộc) |

## Chạy trên máy

Cần Node.js 22.12 trở lên và Docker Desktop.

```bash
npm install
cp backend/.env.example backend/.env
npm run db:up       # bật PostgreSQL (cổng 5433) và Redis (cổng 6380)
npm run db:setup    # tạo bảng, nạp câu hỏi và tài khoản demo
npm run dev         # web http://localhost:5173, API http://localhost:4000
```

Tài khoản demo do lệnh `db:setup` tạo: `minhanh@brainarena.local`, `quocbao@brainarena.local` và `admin@brainarena.local` (quản trị). Mật khẩu là giá trị `SEED_DEMO_PASSWORD` trong `backend/.env`. Các tài khoản này không được tạo khi `NODE_ENV=production`.

Muốn thử đấu 1v1 trên một máy, đăng nhập hai tài khoản ở hai trình duyệt khác nhau, hoặc một cửa sổ thường và một cửa sổ ẩn danh.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm test` | Test máy chủ, cần PostgreSQL đang chạy. Dùng database riêng, không đụng dữ liệu của bạn |
| `npm run typecheck` / `npm run lint` | Kiểm tra kiểu dữ liệu / ESLint |
| `npm run build` rồi `npm start` | Bản production |
| `npm run db:migrate -w backend` | Tạo migration sau khi sửa `schema.prisma` |

## Cách máy chủ chống gian lận

- Đáp án và giải thích chỉ được gửi về sau khi người chơi đã trả lời.
- Máy chủ tự đo thời gian và chấm điểm; điểm do trình duyệt gửi lên bị bỏ qua.
- Mỗi câu chỉ tính một lần, kể cả khi gửi nhiều yêu cầu cùng lúc.
- Trong trận 1v1, lựa chọn của đối thủ chỉ lộ ra khi công bố đáp án.

## Giới hạn hiện tại

Trận 1v1 đang diễn ra nằm trong bộ nhớ của một tiến trình máy chủ. Khởi động lại máy chủ thì trận dở dang bị hủy (không tính điểm), và chưa chạy được nhiều máy chủ song song cho phần đấu.
