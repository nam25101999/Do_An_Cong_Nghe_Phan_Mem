'use client';
import { useQuery } from '@tanstack/react-query';
import { Empty, Failed, Loading, Stat } from '../bits';
import { api } from '@/lib/api';
import { num, when } from '@/lib/types';

interface System { uptimeMs: number; memoryMb: number; dbMs: number; cache: string; online: number; searching: number; rooms: number; requests: number; errors: number; slow: number; p50: number; p95: number; slowest: { route: string; count: number; maxMs: number }[]; recentErrors: { id: number; source: string; message: string; stack: string; createdAt: string }[]; audit: { id: number; action: string; admin: string; createdAt: string }[] }
const uptime = (ms: number) => { const m = Math.floor(ms / 60_000), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24} giờ` : h ? `${h} giờ ${m % 60} phút` : `${m} phút`; };
export function SystemTab() {
  const { data: s, error, refetch } = useQuery({ queryKey: ['admin', 'system'], queryFn: () => api<System>('/admin/system'), staleTime: 0, refetchInterval: 10_000 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!s) return <Loading />;
  return <div className="grid gap-5"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Đang trực tuyến" value={num(s.online)} hint={`${s.searching} người đang tìm trận`} /><Stat label="Phòng đang mở" value={num(s.rooms)} /><Stat label="Thời gian phản hồi" value={`${s.p50} ms`} hint={`95% yêu cầu dưới ${s.p95} ms`} /><Stat label="Lỗi máy chủ" value={num(s.errors)} hint={`Trên ${num(s.requests)} yêu cầu`} className={s.errors ? 'text-bad' : 'text-good'} /><Stat label="Đã chạy được" value={uptime(s.uptimeMs)} /><Stat label="Bộ nhớ" value={`${s.memoryMb} MB`} /><Stat label="PostgreSQL" value={`${s.dbMs} ms`} hint="Một truy vấn thử" /><Stat label="Bộ nhớ đệm" value={s.cache === 'redis' ? 'Redis' : 'Trong tiến trình'} hint={s.cache === 'redis' ? 'Đang kết nối' : 'Không có Redis'} /></div>
    {s.slowest.length > 0 && <section className="panel p-5"><h2 className="mb-3 text-lg font-semibold">Yêu cầu chậm (trên 500 ms)</h2><ul className="grid gap-2 text-sm">{s.slowest.map(r => <li key={r.route} className="flex justify-between gap-4"><code>{r.route}</code><span className="whitespace-nowrap text-muted-foreground">{r.count} lần, lâu nhất {num(r.maxMs)} ms</span></li>)}</ul></section>}
    <div className="grid gap-5 lg:grid-cols-2"><section><h2 className="mb-3 text-lg font-semibold">Lỗi gần đây</h2>{s.recentErrors.length ? <ul className="panel divide-y">{s.recentErrors.map(e => <li key={e.id} className="p-3 text-sm"><details><summary className="cursor-pointer"><span className="text-muted-foreground">{when(e.createdAt)}</span> {e.source}<p className="mt-1 text-bad">{e.message}</p></summary><pre className="mt-2 max-h-48 overflow-auto rounded bg-background p-2 text-xs whitespace-pre-wrap">{e.stack}</pre></details></li>)}</ul> : <Empty title="Không có lỗi nào trong 14 ngày" />}</section>
      <section><h2 className="mb-3 text-lg font-semibold">Thao tác của quản trị viên</h2>{s.audit.length ? <ul className="panel divide-y">{s.audit.map(a => <li key={a.id} className="flex justify-between gap-3 p-3 text-sm"><span><strong>{a.admin}</strong>: {a.action}</span><span className="whitespace-nowrap text-muted-foreground">{when(a.createdAt)}</span></li>)}</ul> : <Empty title="Chưa có thao tác nào" />}</section></div></div>;
}
