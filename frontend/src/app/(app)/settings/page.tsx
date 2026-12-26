'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { AVATARS } from '@/components/avatar-art';
import { Avatar, PageHead } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { DeleteAccount } from '@/components/delete-account';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/api';
import { play, setSound, soundOn } from '@/lib/sound';
import type { Frame, Me } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const me = useMe().data!, client = useQueryClient(), [avatar, setAvatar] = useState(me.avatar), [frame, setFrame] = useState(me.frame), frames = useQuery({ queryKey: ['frames'], queryFn: () => api<Frame[]>('/frames'), staleTime: 0 }).data, [sound, setSoundState] = useState(soundOn), done = ({ user }: { user: Me }) => { client.setQueryData(['me'], user); void client.invalidateQueries({ queryKey: ['profile'] }); };
  const profile = useMutation({ mutationFn: (displayName: string) => api<{ user: Me }>('/players/me', { method: 'PATCH', body: { displayName, avatar, frame } }), onSuccess: r => { done(r); toast.success('Đã lưu hồ sơ'); } });
  const password = useMutation({ mutationFn: (body: Record<string, FormDataEntryValue>) => api<{ user: Me }>('/auth/password', { body }), onSuccess: r => { done(r); toast.success('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.'); } });
  return <><PageHead title="Cài đặt" /><div className="grid items-start gap-5 lg:grid-cols-2">
    <form className="plate grid gap-5 p-5 [--c:26px] sm:p-7" onSubmit={e => { e.preventDefault(); profile.mutate(String(new FormData(e.currentTarget).get('displayName'))); }}><div className="flex items-center gap-5"><FramedAvatar player={{ avatar, frame, tier: me.tier }} className="size-28" /><div><h2 className="font-display text-2xl font-bold">Hồ sơ</h2><p className="text-sm text-muted-foreground">Người khác thấy bạn như thế này.</p></div></div><div className="grid gap-1.5"><Label htmlFor="displayName">Tên hiển thị</Label><Input id="displayName" name="displayName" defaultValue={me.displayName} maxLength={40} required className="h-11" /></div>
      <fieldset><legend className="mb-2 text-sm font-medium">Ảnh đại diện</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{Object.entries(AVATARS).map(([key, { name }]) => <button key={key} type="button" title={name} aria-label={name} aria-pressed={avatar === key} onClick={() => setAvatar(key)} className={cn('grid place-items-center rounded-lg border-2 border-transparent p-1 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-input', avatar === key && 'border-neon bg-primary/25 hover:border-neon')}><Avatar name={key} className="size-full max-w-16" /></button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm font-medium">Khung avatar</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{frames?.map(f => <button key={f.code} type="button" aria-pressed={frame === f.code} disabled={!f.unlocked} onClick={() => setFrame(f.code)} className={cn('grid content-start justify-items-center gap-2 rounded-lg border-2 p-3 text-center text-sm enabled:hover:border-input', frame === f.code && 'border-primary bg-primary/20 enabled:hover:border-primary')}><FramedAvatar player={{ avatar, frame: f.code, tier: me.tier }} fx={false} className={cn('size-16', !f.unlocked && 'opacity-45 grayscale')} /><span className="font-semibold">{f.name}</span><span className="text-xs text-muted-foreground">{f.hint}{!f.unlocked && ` (${f.progress}/${f.threshold})`}</span></button>)}</div></fieldset>{profile.error && <p role="alert" className="text-sm text-bad">{profile.error.message}</p>}<Button className="justify-self-start" disabled={profile.isPending}>Lưu hồ sơ</Button></form>
    <form method="post" className="panel grid gap-5 p-6" onSubmit={e => { e.preventDefault(); const form = e.currentTarget; password.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() }); }}><h2 className="font-display text-2xl font-bold">Đổi mật khẩu</h2><input type="text" name="username" autoComplete="username" defaultValue={me.email} hidden readOnly /><div className="grid gap-1.5"><Label htmlFor="current">Mật khẩu hiện tại</Label><Input id="current" name="current" type="password" autoComplete="current-password" required className="h-11" /></div><div className="grid gap-1.5"><Label htmlFor="next">Mật khẩu mới</Label><Input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required className="h-11" /></div>{password.error && <p role="alert" className="text-sm text-bad">{password.error.message}</p>}<Button className="justify-self-start" disabled={password.isPending}>Đổi mật khẩu</Button></form>
    <section className="panel flex items-center justify-between gap-4 p-6"><div><h2 className="font-display text-2xl font-bold">Âm thanh</h2><p className="text-sm text-muted-foreground">Tiếng báo đúng, sai và khi vào trận. Chỉ áp dụng cho trình duyệt này.</p></div><Switch aria-label="Bật âm thanh" checked={sound} onCheckedChange={v => { setSound(v); setSoundState(v); if (v) play('right'); }} /></section>
    {me.role !== 'ADMIN' && <DeleteAccount />}</div></>;
}
