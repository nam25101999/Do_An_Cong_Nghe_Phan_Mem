// Lỗi có chủ đích, thông báo được phép hiện cho người dùng.
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
