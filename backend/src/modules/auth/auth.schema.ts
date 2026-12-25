import { z } from 'zod';

const email = z.string('Thiếu email').trim().toLowerCase().max(254, 'Email quá dài').pipe(z.email('Email không hợp lệ'));

export const registerSchema = z.object({
  name: z.string('Thiếu tên').trim().min(1, 'Vui lòng nhập tên').max(60, 'Tên tối đa 60 ký tự'),
  email,
  password: z.string('Thiếu mật khẩu').min(8, 'Mật khẩu cần ít nhất 8 ký tự').max(128, 'Mật khẩu tối đa 128 ký tự'),
});

export const loginSchema = z.object({
  email,
  password: z.string('Thiếu mật khẩu').max(128, 'Mật khẩu tối đa 128 ký tự'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
