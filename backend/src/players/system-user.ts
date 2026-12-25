// Tên đăng nhập của người thật chỉ gồm chữ, số và gạch dưới. Dấu chấm dành riêng cho tài khoản hệ thống:
// máy luyện tập và tài khoản đã xóa. Các tài khoản này luôn bị khóa nên không đăng nhập hay lên bảng xếp hạng được.
export const BOT_USERNAME = 'may.luyen.tap';
export const REAL_USER = { NOT: { username: { contains: '.' } } };
export const deletedUsername = (id: string) => `da.xoa.${id.replaceAll('-', '').slice(0, 12)}`;
