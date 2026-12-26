'use client';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { api } from '@/lib/api';
import { useSetMe } from '@/lib/use-me';

export function DeleteAccount() {
  const router = useRouter(), setMe = useSetMe();
  const remove = useMutation({ mutationFn: (password: string) => api('/auth/delete', { body: { password } }), onSuccess: () => { router.replace('/'); setMe(null); toast.success('Tài khoản của bạn đã được xóa'); } });
  return <section className="panel flex flex-wrap items-center justify-between gap-4 p-6"><div className="min-w-56 flex-1"><h2 className="font-display text-2xl font-bold">Xóa tài khoản</h2><p className="text-sm text-muted-foreground">Xóa tên, email và thứ hạng của bạn. Không khôi phục được.</p></div>
    <Dialog onOpenChange={() => remove.reset()}><DialogTrigger asChild><Button variant="outline" className="text-bad">Xóa tài khoản</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Xóa tài khoản vĩnh viễn?</DialogTitle><DialogDescription>Tên, email, thứ hạng và nhiệm vụ của bạn sẽ bị xóa. Các trận đã đấu vẫn còn trong lịch sử của đối thủ dưới tên “Người chơi đã xóa”.</DialogDescription></DialogHeader>
      <form method="post" className="grid gap-4" onSubmit={e => { e.preventDefault(); remove.mutate(String(new FormData(e.currentTarget).get('password'))); }}><div className="grid gap-1.5"><Label htmlFor="delete-password">Nhập mật khẩu để xác nhận</Label><Input id="delete-password" name="password" type="password" autoComplete="current-password" required className="h-11" /></div>{remove.error && <p role="alert" className="text-sm text-bad">{remove.error.message}</p>}<Button variant="destructive" disabled={remove.isPending}>Xóa vĩnh viễn</Button></form></DialogContent></Dialog></section>;
}
