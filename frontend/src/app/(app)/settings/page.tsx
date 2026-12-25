'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { AVATARS, PageHead } from '@/components/bits';
import { DeleteAccount } from '@/components/delete-account';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/api';
import { play, setSound, soundOn } from '@/lib/sound';
import type { Me } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const me = useMe().data!, client = useQueryClient(), [avatar, setAvatar] = useState(me.avatar), [sound, setSoundState] = useState(soundOn), done = ({ user }: { user: Me }) => { client.setQueryData(['me'], user); void client.invalidateQueries({ queryKey: ['profile'] }); };
  const profile = useMutation({ mutationFn: (displayName: string) => api<{ user: Me }>('/players/me', { method: 'PATCH', body: { displayName, avatar } }), onSuccess: r => { done(r); toast.success('Đã lưu hồ sơ'); } });
  const password = useMutation({ mutationFn: (body: Record<string, FormDataEntryValue>) => api<{ user: Me }>('/auth/password', { body }), onSuccess: r => { done(r); toast.success('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.'); } });
  return <><PageHead title="Cài đặt" /><div className="grid items-start gap-5 lg:grid-cols-2">
    <form className="panel grid gap-5 p-6" onSubmit={e => { e.preventDefault(); profile.mutate(String(new FormData(e.currentTarget).get('displayName'))); }}><h2 className="text-xl font-semibold">Hồ sơ</h2><div className="grid gap-1.5"><Label htmlFor="displayName">Tên hiển thị</Label><Input id="displayName" name="displayName" defaultValue={me.displayName} maxLength={40} required className="h-11" /></div>
      <fieldset><legend className="mb-2 text-sm font-medium">Ảnh đại diện</legend><div className="flex flex-wrap gap-2">{Object.entries(AVATARS).map(([key, [emoji, label]]) => <button key={key} type="button" aria-label={label} aria-pressed={avatar === key} onClick={() => setAvatar(key)} className={cn('grid size-13 place-items-center rounded-lg border-2 text-2xl hover:border-input', avatar === key && 'border-primary bg-primary/20 hover:border-primary')}>{emoji}</button>)}</div></fieldset>{profile.error && <p role="alert" className="text-sm text-bad">{profile.error.message}</p>}<Button className="justify-self-start" disabled={profile.isPending}>Lưu hồ sơ</Button></form>
    <form method="post" className="panel grid gap-5 p-6" onSubmit={e => { e.preventDefault(); const form = e.currentTarget; password.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() }); }}><h2 className="text-xl font-semibold">Đổi mật khẩu</h2><input type="text" name="username" autoComplete="username" defaultValue={me.email} hidden readOnly /><div className="grid gap-1.5"><Label htmlFor="current">Mật khẩu hiện tại</Label><Input id="current" name="current" type="password" autoComplete="current-password" required className="h-11" /></div><div className="grid gap-1.5"><Label htmlFor="next">Mật khẩu mới</Label><Input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required className="h-11" /></div>{password.error && <p role="alert" className="text-sm text-bad">{password.error.message}</p>}<Button className="justify-self-start" disabled={password.isPending}>Đổi mật khẩu</Button></form>
    <section className="panel flex items-center justify-between gap-4 p-6"><div><h2 className="text-xl font-semibold">Âm thanh</h2><p className="text-sm text-muted-foreground">Tiếng báo đúng, sai và khi vào trận. Chỉ áp dụng cho trình duyệt này.</p></div><Switch aria-label="Bật âm thanh" checked={sound} onCheckedChange={v => { setSound(v); setSoundState(v); if (v) play('right'); }} /></section>
    {me.role !== 'ADMIN' && <DeleteAccount />}</div></>;
}
