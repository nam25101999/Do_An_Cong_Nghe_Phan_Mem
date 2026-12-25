# Thiết kế nội thất

Trang web thiết kế nhà bằng kéo thả: nhập kích thước hoặc diện tích căn nhà, chia phòng, xếp đồ trong từng phòng, xem và sửa ngay trong nhà 3D, rồi lưu vào tài khoản.

**Công nghệ:** React, TypeScript, Vite, Zustand, Three.js · Node.js, Express, Prisma, PostgreSQL · Docker, GitHub Actions

## Chạy trên máy

Cần Node.js 24 trở lên và Docker Desktop đang bật.

```
npm install
cp backend/.env.example backend/.env
npm run db:up
npm run db:migrate
npm run dev
```

Mở http://localhost:5173. API chạy ở cổng 4000, PostgreSQL ở cổng 5433.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm test` | Chạy test (test backend cần `npm run db:up`) |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run build` | Build cả hai phần |
| `npm start` | Chạy bản đã build, backend phục vụ luôn frontend |

## Cấu trúc

```
frontend/src/
  api/                 gọi backend
  features/editor/     bản vẽ: model/ (tính toán, trạng thái), components/ (giao diện)
  features/viewer3d/   nhà 3D: tường và cửa, vật liệu, mô hình đồ, đi lại
  features/account/    đăng nhập, lưu và mở thiết kế
  shared/              thành phần dùng chung
backend/
  prisma/              cấu trúc cơ sở dữ liệu và migrations
  src/config/          đọc và kiểm tra biến môi trường
  src/middleware/      kiểm tra dữ liệu vào, xử lý lỗi
  src/modules/         mỗi tính năng một thư mục: routes, service, schema
  tests/               test API với PostgreSQL thật
```

## API

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout` | Tài khoản |
| GET | `/api/auth/me` | Người đang đăng nhập |
| GET, POST | `/api/designs` | Danh sách, tạo thiết kế |
| GET, PUT, DELETE | `/api/designs/:id` | Xem, sửa, xóa một thiết kế |

Hãng, mẫu và giá trong `products.ts` là dữ liệu minh họa.

Khi thêm loại phòng, hình đồ vật ở `catalog.ts` hoặc vật liệu ở `finishes.ts` (frontend), thêm vào `designs.schema.ts` (backend). Có test báo lỗi nếu loại phòng hoặc hình đồ vật lệch nhau.
