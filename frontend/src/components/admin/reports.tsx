'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DifficultyTag, Empty, Failed, Figure, Loading } from '../bits';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useCategories } from './categories';
import { QuestionForm, type AdminQuestion } from './questions';
import { api } from '@/lib/api';
import { REASON, when } from '@/lib/types';

interface Report { id: number; reason: keyof typeof REASON; note: string; status: string; createdAt: string; user: { username: string; displayName: string }; question: AdminQuestion }
export function ReportsTab() {
  const client = useQueryClient(), categories = useCategories(), [status, setStatus] = useState('OPEN'), [editing, setEditing] = useState<Report | null>(null);
  const { data, error, refetch } = useQuery({ queryKey: ['admin', 'reports', status], queryFn: () => api<Report[]>(`/admin/reports?status=${status}`), staleTime: 0 });
  const close = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => api(`/admin/reports/${id}/close`, { body: { status } }), onSuccess: () => { toast.success('Đã cập nhật báo cáo'); void client.invalidateQueries({ queryKey: ['admin'] }); }, onError: e => toast.error(e.message) });
  return <Tabs value={status} onValueChange={setStatus} className="gap-4"><TabsList><TabsTrigger value="OPEN">Chờ xử lý</TabsTrigger><TabsTrigger value="CLOSED">Đã đóng</TabsTrigger></TabsList>
    <TabsContent value={status}>
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : !data.length ? <Empty title={status === 'OPEN' ? 'Không có báo cáo nào đang chờ' : 'Chưa có báo cáo nào được đóng'} /> : <ul className="grid gap-3">{data.map(r => <li key={r.id} className="panel grid gap-3 p-4"><div className="flex flex-wrap items-center gap-2 text-sm"><strong className="text-warn">{REASON[r.reason]}</strong><span className="text-muted-foreground">{r.user.displayName}, {when(r.createdAt)}</span>{r.status !== 'OPEN' && <span className="text-muted-foreground">{r.status === 'RESOLVED' ? 'Đã xử lý' : 'Đã bỏ qua'}</span>}</div>{r.note && <p className="border-l-2 border-input pl-3">{r.note}</p>}<div><p className="font-semibold">{r.question.text}</p>{r.question.figure && <div className="my-3 w-fit"><Figure value={r.question.figure} /></div>}<p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><DifficultyTag value={r.question.difficulty} />{r.question.category.name}<span>Đáp án: {r.question.options[r.question.answerIndex]}</span></p></div>
      {r.status === 'OPEN' && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setEditing(r)}><Pencil />Sửa câu hỏi</Button><Button size="sm" disabled={close.isPending} onClick={() => close.mutate({ id: r.id, status: 'RESOLVED' })}>Đã xử lý</Button><Button size="sm" variant="ghost" disabled={close.isPending} onClick={() => close.mutate({ id: r.id, status: 'DISMISSED' })}>Bỏ qua</Button></div>}</li>)}</ul>}
    <Dialog open={!!editing} onOpenChange={o => { if (!o) setEditing(null); }}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>Sửa câu hỏi</DialogTitle><DialogDescription>Lưu xong thì báo cáo này được đánh dấu là đã xử lý.</DialogDescription></DialogHeader>{editing && <QuestionForm value={editing.question} categories={categories.data ?? []} onDone={() => { close.mutate({ id: editing.id, status: 'RESOLVED' }); setEditing(null); }} />}</DialogContent></Dialog></TabsContent></Tabs>;
}
