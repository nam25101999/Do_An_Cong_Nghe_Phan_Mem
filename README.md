# Brain Arena

Đấu trường trí tuệ trực tuyến bằng tiếng Việt: giải đố IQ, logic, toán, thị giác, trí nhớ và kiến thức. Chơi một mình hoặc đấu 1v1 theo thời gian thực.

## Có gì

- **Chơi đơn**: 10 câu, chọn chủ đề và độ khó, có giải thích từng câu.
- **Thử thách ngày**: một đề chung cho mọi người, mỗi người một lượt, đổi đề lúc 0 giờ (giờ Việt Nam).
- **Sinh tồn**: ba mạng, câu hỏi khó dần.
- **Đấu 1v1**: ghép trận theo điểm hạng, hoặc tạo phòng và mời bạn bằng mã. Xử lý mất kết nối, hết giờ, bỏ cuộc.
- **Giải đấu** loại trực tiếp 4, 8 hoặc 16 người, trận tự mở khi đến lượt.
- **Bạn bè**: kết bạn, xem ai đang trực tuyến và vừa chơi gì, mời thẳng vào phòng đấu, có bảng xếp hạng riêng.
- **Câu trí nhớ**: hình hiện vài giây rồi biến mất. Máy chủ giữ nhịp, trả lời sớm bị từ chối.
- **Khung avatar** mở bằng thành tích thật.
- **Luyện tập với máy** ba trình độ, không đổi điểm hạng.
- **Đấu lại** ngay sau trận phòng riêng (khi cả hai đồng ý) hoặc trận với máy.
- XP, cấp độ, bậc hạng Elo, thành tựu, chuỗi ngày, nhiệm vụ ngày và tuần, mùa giải theo tháng.
- Bảng xếp hạng tuần, mùa, toàn cầu và điểm hạng.
- **Quản trị**: thống kê, câu hỏi, báo lỗi từ người chơi, chủ đề, người chơi, giải đấu, theo dõi hệ thống.

## Công nghệ

| Phần | Dùng |
| --- | --- |
| `frontend/` | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Motion |
| `backend/` | NestJS, Prisma, PostgreSQL, Socket.IO, Redis (bộ nhớ đệm, không bắt buộc) |
| `mobile/` | App Android và iOS bằng Expo, React Native. Cách chạy ở [mobile/README.md](mobile/README.md) |
| `e2e/` | Playwright và axe: luồng chính, tràn khung và trợ năng ở bốn cỡ màn hình |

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

Muốn thử đấu 1v1 trên một máy, mở `http://localhost:5173` và `http://127.0.0.1:5173` rồi đăng nhập hai tài khoản khác nhau. Hai địa chỉ này giữ phiên đăng nhập riêng.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm test` | Test máy chủ, cần PostgreSQL đang chạy. Dùng database riêng, không đụng dữ liệu của bạn |
| `npm run e2e` | Test giao diện trên Chrome, tự dựng bản production ở cổng 5183 và 4100 với database riêng |
| `npm run typecheck` / `npm run lint` | Kiểm tra kiểu dữ liệu / ESLint |
| `npm run build` rồi `npm start` | Bản production |
| `npm run db:migrate -w backend` | Tạo migration sau khi sửa `schema.prisma` |

Làm việc cùng AI: quy tắc chung nằm trong [AGENTS.md](AGENTS.md).

## Cách máy chủ chống gian lận

- Đáp án và giải thích chỉ được gửi về sau khi người chơi đã trả lời.
- Máy chủ tự đo thời gian và chấm điểm; điểm do trình duyệt gửi lên bị bỏ qua.
- Mỗi câu chỉ tính một lần, kể cả khi gửi nhiều yêu cầu cùng lúc.
- Trang quản trị nêu người trả lời đúng nhanh bất thường và cặp hay nhường nhau, để người thật xem lại. Hệ thống không tự khóa ai.
- Trong trận 1v1, lựa chọn của đối thủ chỉ lộ ra khi công bố đáp án.

## Giới hạn hiện tại

Trận 1v1 đang diễn ra nằm trong bộ nhớ của một tiến trình máy chủ. Khởi động lại máy chủ thì trận dở dang bị hủy (không tính điểm), và chưa chạy được nhiều máy chủ song song cho phần đấu.

Một tiến trình máy chủ phục vụ khoảng 250 yêu cầu mỗi giây trên máy phát triển. Cách đo và số liệu nằm trong `IMPROVEMENTS.md`.

Khi đưa lên mạng, proxy ngoài cùng (nginx, Caddy…) phải tự ghi đè `X-Forwarded-For`, nếu không giới hạn theo IP có thể bị né. Tình trạng và lỗi còn tồn tại nằm trong `PROJECT_STATUS.md` và `BUGS.md`.
