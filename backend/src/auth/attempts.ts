import { HttpException, Injectable } from '@nestjs/common';

// Giới hạn không dựa vào IP: header X-Forwarded-For do trình duyệt gửi có thể bị giả để né giới hạn theo IP.
@Injectable()
export class Attempts {
  private readonly hits = new Map<string, { count: number; until: number }>();

  // Tính một lượt ngay trước khi làm, để nhiều yêu cầu gửi cùng lúc không lọt qua hết.
  take(key: string, limit: number, windowMs: number, now = Date.now()) {
    const hit = this.hits.get(key);
    if (!hit || hit.until <= now) {
      if (this.hits.size >= 10_000) for (const [k, h] of this.hits) if (h.until <= now) this.hits.delete(k);
      this.hits.set(key, { count: 1, until: now + windowMs });
      return;
    }
    if (hit.count >= limit) throw new HttpException(`Bạn thử quá nhiều lần, chờ ${Math.ceil((hit.until - now) / 60_000)} phút rồi thử lại nhé`, 429);
    hit.count++;
  }
  clear(key: string) { this.hits.delete(key); }
}
