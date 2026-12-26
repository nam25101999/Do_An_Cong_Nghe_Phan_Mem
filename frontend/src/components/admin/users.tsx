'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Empty, Failed, Loading } from '../bits';
import { Confirm } from '../confirm';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Pager, Search } from './shared';
import { SuspectsPanel } from './suspects';
import { api } from '@/lib/api';
import { num, type Player } from '@/lib/types';
import { useMe } from '@/lib/use-me';

interface Row extends Player { id: string; email: string; role: 'USER' | 'ADMIN'; banned: boolean; gamesPlayed: number; createdAt: string }
export function UsersTab() {
  const me = useMe().data!, client = useQueryClient(), [page, setPage] = useState(1), [q, setQ] = useState('');
  const { data, error, refetch } = useQuery({ queryKey: ['admin', 'users', page, q], queryFn: () => api<{ total: number; pages: number; rows: Row[] }>(`/admin/users?${new URLSearchParams({ page: String(page), q })}`), placeholderData: keepPreviousData });
  const change = useMutation({ mutationFn: ({ id, ...body }: { id: string; role?: string; banned?: boolean }) => api(`/admin/users/${id}`, { method: 'PATCH', body }), onSuccess: () => { toast.success('Đã cập nhật người chơi'); void client.invalidateQueries({ queryKey: ['admin', 'users'] }); }, onError: e => toast.error(e.message) });
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null);
  const reset = useMutation({ mutationFn: (u: Row) => api<{ password: string }>(`/admin/users/${u.id}/password`, { method: 'POST' }), onSuccess: (r, u) => setTemp({ name: u.displayName, password: r.password }), onError: e => toast.error(e.message) });
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  return <><SuspectsPanel /><Dialog open={!!temp} onOpenChange={o => { if (!o) setTemp(null); }}><DialogContent><DialogHeader><DialogTitle>Mật khẩu tạm của {temp?.name}</DialogTitle><DialogDescription>Chỉ hiện một lần. Gửi riêng cho người chơi và nhắc họ đổi lại trong Cài đặt.</DialogDescription></DialogHeader><p className="rounded-md bg-background p-4 text-center font-mono font-display text-xl font-bold break-all select-all">{temp?.password}</p></DialogContent></Dialog><div className="mb-4"><Search label="Tìm theo tên hoặc email" onSearch={search} /></div>
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : !data.rows.length ? <Empty title="Không tìm thấy người chơi nào" /> : <><div className="panel overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Người chơi</TableHead><TableHead>Email</TableHead><TableHead className="text-right">Cấp</TableHead><TableHead className="text-right">Điểm hạng</TableHead><TableHead className="text-right">Số ván</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>{data.rows.map(u => <TableRow key={u.id}>
      <TableCell><div className="flex items-center gap-2.5"><Avatar name={u.avatar} className="size-8 text-base" /><div><p className="font-semibold">{u.displayName}</p><p className="text-xs text-muted-foreground">@{u.username}{u.role === 'ADMIN' && <span className="text-violet-soft">, quản trị viên</span>}{u.banned && <span className="text-bad">, đang bị khóa</span>}</p></div></div></TableCell><TableCell>{u.email}</TableCell><TableCell className="text-right tabular-nums">{u.level}</TableCell><TableCell className="text-right tabular-nums">{num(u.rating)}</TableCell><TableCell className="text-right tabular-nums">{num(u.gamesPlayed)}</TableCell>
      <TableCell className="text-right">{u.id === me.id ? <span className="text-sm text-muted-foreground">Bạn</span> : <div className="flex justify-end gap-2">
        {u.role !== 'ADMIN' && <Confirm title={`Cấp mật khẩu tạm cho ${u.displayName}?`} text="Mật khẩu cũ hết hiệu lực và mọi thiết bị của người này bị đăng xuất." action="Cấp mật khẩu tạm" onConfirm={() => reset.mutate(u)}><Button size="icon-sm" variant="outline" aria-label={`Cấp mật khẩu tạm cho ${u.displayName}`} title="Cấp mật khẩu tạm" disabled={reset.isPending}><KeyRound /></Button></Confirm>}
        <Confirm title={u.role === 'ADMIN' ? `Bỏ quyền quản trị của ${u.displayName}?` : `Cho ${u.displayName} làm quản trị viên?`} text={u.role === 'ADMIN' ? 'Người này sẽ không vào được trang quản trị nữa.' : 'Người này sẽ sửa được câu hỏi và khóa được tài khoản khác.'} action={u.role === 'ADMIN' ? 'Bỏ quyền' : 'Cấp quyền'} onConfirm={() => change.mutate({ id: u.id, role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' })}><Button size="sm" variant="outline" disabled={change.isPending}>{u.role === 'ADMIN' ? 'Bỏ quyền' : 'Cấp quyền'}</Button></Confirm>
        {u.banned ? <Button size="sm" variant="outline" disabled={change.isPending} onClick={() => change.mutate({ id: u.id, banned: false })}>Mở khóa</Button> : <Confirm title={`Khóa tài khoản ${u.displayName}?`} text="Người này bị đăng xuất ngay và không đăng nhập lại được cho đến khi mở khóa. Dữ liệu vẫn được giữ." action="Khóa tài khoản" onConfirm={() => change.mutate({ id: u.id, banned: true })}><Button size="sm" variant="destructive" disabled={change.isPending}>Khóa</Button></Confirm>}</div>}</TableCell></TableRow>)}</TableBody></Table></div><Pager page={page} pages={data.pages} total={data.total} onPage={setPage} /></>}</>;
}
