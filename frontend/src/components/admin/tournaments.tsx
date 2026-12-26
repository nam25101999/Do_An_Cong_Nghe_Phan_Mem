'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Empty, Failed, Loading } from '../bits';
import { Confirm } from '../confirm';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Pick } from './shared';
import { api } from '@/lib/api';
import { TOURNAMENT_STATUS, when, type TournamentRow } from '@/lib/types';

const local = (minutes: number) => { const d = new Date(Date.now() + minutes * 60_000); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
export function TournamentsTab() {
  const client = useQueryClient(), [size, setSize] = useState('8'), [start] = useState(() => local(30)), { data, error, refetch } = useQuery({ queryKey: ['tournaments'], queryFn: () => api<TournamentRow[]>('/tournaments'), staleTime: 0 });
  // Danh sách còn đang tải lần đầu thì phải hủy lượt đó, nếu không lần làm mới bị gộp vào và thiếu giải vừa mở.
  const reload = async () => { await client.cancelQueries({ queryKey: ['tournaments'] }); await client.invalidateQueries({ queryKey: ['tournaments'] }); };
  const create = useMutation({ mutationFn: (f: FormData) => api('/tournaments', { body: { name: f.get('name'), size: Number(size), startsAt: new Date(String(f.get('startsAt'))).toISOString() } }), onSuccess: () => { toast.success('Đã mở giải đấu'); void reload(); } });
  const cancel = useMutation({ mutationFn: (id: string) => api(`/tournaments/${id}`, { method: 'DELETE' }), onSuccess: () => { toast.success('Đã hủy giải đấu'); void reload(); }, onError: e => toast.error(e.message) });
  return <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.5fr]"><form className="panel grid gap-4 p-5" onSubmit={e => { e.preventDefault(); create.mutate(new FormData(e.currentTarget)); }}><h2 className="font-display text-xl font-bold">Mở giải mới</h2><div className="grid gap-1.5"><Label htmlFor="t-name">Tên giải</Label><Input id="t-name" name="name" minLength={3} maxLength={60} required placeholder="Cúp cuối tuần" /></div><Pick id="t-size" label="Số người tối đa" value={size} onChange={setSize} options={[['4', '4 người'], ['8', '8 người'], ['16', '16 người']]} /><div className="grid gap-1.5"><Label htmlFor="t-start">Giờ bắt đầu</Label><Input id="t-start" name="startsAt" type="datetime-local" defaultValue={start} required /></div>{create.error && <p role="alert" className="text-sm text-bad">{create.error.message}</p>}<Button disabled={create.isPending} className="justify-self-start">Mở giải</Button><p className="text-sm text-muted-foreground">Giải cần ít nhất 2 người. Thiếu người thì hệ thống tự hủy lúc bắt đầu.</p></form>
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : !data.length ? <Empty title="Chưa có giải đấu nào" /> : <ul className="panel divide-y">{data.map(t => <li key={t.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-44 flex-1"><Link href={`/tournaments/${t.id}`} className="font-semibold underline-offset-4 hover:underline">{t.name}</Link><p className="text-sm text-muted-foreground">{when(t.startsAt)}, {t.players}/{t.size} người, <span className={TOURNAMENT_STATUS[t.status].className}>{TOURNAMENT_STATUS[t.status].label}</span></p></div>{t.status === 'OPEN' && <Confirm title={`Hủy ${t.name}?`} text="Người đã đăng ký sẽ thấy giải bị hủy. Không mở lại được." action="Hủy giải" onConfirm={() => cancel.mutate(t.id)}><Button size="sm" variant="outline">Hủy giải</Button></Confirm>}</li>)}</ul>}</div>;
}
