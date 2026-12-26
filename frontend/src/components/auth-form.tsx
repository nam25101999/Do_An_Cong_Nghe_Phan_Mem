'use client';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { BrainStage, Glow } from './dashboard/hero';
import { Logo } from './logo';
import { Backdrop } from './particles';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { api, ApiError } from '@/lib/api';
import type { Me } from '@/lib/types';
import { useSetMe } from '@/lib/use-me';

const FIELDS = {
  displayName: { label: 'Tên hiển thị', type: 'text', autoComplete: 'nickname', hint: undefined }, username: { label: 'Tên đăng nhập', type: 'text', autoComplete: 'username', hint: '3 đến 20 chữ thường, số hoặc dấu gạch dưới' },
  email: { label: 'Email', type: 'email', autoComplete: 'email', hint: undefined }, password: { label: 'Mật khẩu', type: 'password', autoComplete: 'current-password', hint: 'Ít nhất 8 ký tự' },
} as const;
// Chỉ quay lại đường dẫn trong trang này, không nhận địa chỉ ngoài.
const safeNext = (v: string | null) => (v && /^\/(?![/\\])/.test(v) ? v : '/dashboard');

function Form({ register }: { register: boolean }) {
  const router = useRouter(), params = useSearchParams(), setMe = useSetMe();
  const submit = useMutation({ mutationFn: (body: Record<string, FormDataEntryValue>) => api<{ user: Me }>(register ? '/auth/register' : '/auth/login', { body }), onSuccess: ({ user }) => { setMe(user); router.replace(safeNext(params.get('next'))); } });
  const error = submit.error as ApiError | null, names = (register ? ['displayName', 'username', 'email', 'password'] : ['email', 'password']) as (keyof typeof FIELDS)[];
  const query = params.get('next') ? `?next=${encodeURIComponent(safeNext(params.get('next')))}` : '';
  return <form method="post" noValidate className="plate grid gap-4 p-6 [--c:30px] sm:p-9" onSubmit={e => { e.preventDefault(); submit.mutate(Object.fromEntries(new FormData(e.currentTarget))); }}>
    <h1 className="title mb-1 text-4xl sm:text-5xl">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
    {names.map(name => { const f = FIELDS[name], bad = error?.field === name; return <div key={name} className="grid gap-1.5"><Label htmlFor={name}>{f.label}</Label>
      <Input id={name} name={name} type={f.type} required autoComplete={register && name === 'password' ? 'new-password' : f.autoComplete} aria-invalid={bad} aria-describedby={bad ? 'form-error' : f.hint && register ? `${name}-hint` : undefined} className="h-12" />
      {register && f.hint && <p id={`${name}-hint`} className="text-xs text-muted-foreground">{f.hint}</p>}</div>; })}
    {error && <p id="form-error" role="alert" className="text-sm text-bad">{error.message}</p>}
    <Button type="submit" variant="cta" size="xl" className="mt-1" disabled={submit.isPending}>{submit.isPending && <Loader2 className="animate-spin" />}{register ? 'Tạo tài khoản' : 'Đăng nhập'}</Button>
    <p className="text-center text-sm text-muted-foreground">{register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <Link className="font-semibold text-violet-soft underline underline-offset-4" href={(register ? '/login' : '/register') + query}>{register ? 'Đăng nhập' : 'Tạo tài khoản'}</Link></p>
    {!register && <p className="text-center text-sm text-muted-foreground">Quên mật khẩu? Nhờ quản trị viên cấp mật khẩu tạm, rồi đổi lại trong Cài đặt.</p>}
  </form>;
}
export function AuthPage({ register = false }: { register?: boolean }) {
  return <><Backdrop tone="var(--primary)" /><main className="mx-auto grid min-h-dvh w-full max-w-7xl items-center gap-12 px-4 py-8 lg:grid-cols-[1.15fr_1fr] lg:px-8"><div className="relative max-lg:hidden"><BrainStage className="mx-auto aspect-square w-full max-w-lg" /><p className="title -mt-4 text-center text-5xl xl:text-6xl">Đấu trí, <Glow>không đấu may.</Glow></p></div><div className="mx-auto grid w-full max-w-md gap-6"><Logo /><Suspense><Form register={register} /></Suspense></div></main></>;
}
