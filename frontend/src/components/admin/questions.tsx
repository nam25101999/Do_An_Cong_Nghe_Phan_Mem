'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { DifficultyTag, Empty, Failed, Figure, Loading } from '../bits';
import { Confirm } from '../confirm';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Textarea } from '../ui/textarea';
import { useCategories, type AdminCategory } from './categories';
import { Pager, Pick, Search } from './shared';
import { api } from '@/lib/api';
import { DIFFICULTY, type Difficulty } from '@/lib/types';

export interface AdminQuestion { id: number; categoryId: number; difficulty: Difficulty; text: string; figure: string | null; options: string[]; answerIndex: number; explanation: string; active: boolean; memorizeMs: number | null; category: { name: string } }
const LEVELS = Object.entries(DIFFICULTY).map(([k, v]) => [k, v.label] as [string, string]);

export function QuestionForm({ value, categories, onDone }: { value: AdminQuestion | null; categories: AdminCategory[]; onDone: () => void }) {
  const [form, setForm] = useState<Omit<AdminQuestion, 'id' | 'category'>>(() => value ?? { categoryId: categories[0]?.id ?? 0, difficulty: 'EASY', text: '', figure: '', options: ['', '', '', ''], answerIndex: 0, explanation: '', active: true, memorizeMs: null });
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch })), { categoryId, difficulty, text, figure, options, answerIndex, explanation, active, memorizeMs } = form;
  const save = useMutation({ mutationFn: () => api(value ? `/admin/questions/${value.id}` : '/admin/questions', { method: value ? 'PUT' : 'POST', body: { categoryId, difficulty, text, figure, options, answerIndex, explanation, active, memorizeMs } }), onSuccess: () => { toast.success('Đã lưu câu hỏi'); onDone(); } });
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
    <div className="flex flex-wrap gap-3"><Pick id="q-cat" label="Chủ đề" value={String(categoryId)} onChange={v => set({ categoryId: Number(v) })} options={categories.map(c => [String(c.id), c.name])} /><Pick id="q-level" label="Độ khó" value={difficulty} onChange={v => set({ difficulty: v as Difficulty })} options={LEVELS} /></div>
    <div className="grid gap-1.5"><Label htmlFor="q-text">Đề bài</Label><Textarea id="q-text" value={text} onChange={e => set({ text: e.target.value })} maxLength={500} required /></div>
    <div className="grid gap-1.5"><Label htmlFor="q-figure">Hình (không bắt buộc)</Label><Input id="q-figure" value={figure ?? ''} onChange={e => set({ figure: e.target.value })} maxLength={300} placeholder="● ■ ▲ / ■ ▲ ?" aria-describedby="q-figure-hint" /><p id="q-figure-hint" className="text-xs text-muted-foreground">Cách nhau bằng dấu cách, xuống hàng bằng dấu /</p>{figure?.trim() && <div className="rounded-lg border p-3"><Figure value={figure} /></div>}</div>
    {figure?.trim() && <div className="grid gap-1.5"><Label htmlFor="q-memory">Số giây ghi nhớ (không bắt buộc)</Label><Input id="q-memory" type="number" min={2} max={30} value={memorizeMs ? memorizeMs / 1000 : ''} onChange={e => set({ memorizeMs: e.target.value ? Number(e.target.value) * 1000 : null })} aria-describedby="q-memory-hint" className="w-28" /><p id="q-memory-hint" className="text-xs text-muted-foreground">Điền số giây nếu là câu trí nhớ: hình hiện trong thời gian đó rồi biến mất.</p></div>}
    <fieldset className="grid gap-2"><legend className="mb-2 text-sm font-medium">Đáp án, chọn ô tròn ở đáp án đúng</legend>{options.map((o, i) => <div key={i} className="flex items-center gap-2"><input type="radio" name="answer" aria-label={`Đáp án ${i + 1} là đáp án đúng`} checked={answerIndex === i} onChange={() => set({ answerIndex: i })} className="size-5 accent-good" /><Input aria-label={`Đáp án ${i + 1}`} value={o} maxLength={120} required onChange={e => set({ options: options.map((x, n) => (n === i ? e.target.value : x)) })} /><Button type="button" size="icon" variant="ghost" aria-label={`Bỏ đáp án ${i + 1}`} disabled={options.length <= 2} onClick={() => set({ options: options.filter((_, n) => n !== i), answerIndex: answerIndex === i ? 0 : answerIndex > i ? answerIndex - 1 : answerIndex })}><X /></Button></div>)}{options.length < 6 && <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => set({ options: [...options, ''] })}><Plus />Thêm đáp án</Button>}</fieldset>
    <div className="grid gap-1.5"><Label htmlFor="q-explain">Giải thích</Label><Textarea id="q-explain" value={explanation} onChange={e => set({ explanation: e.target.value })} maxLength={600} required /></div>
    <div className="flex items-center gap-2.5"><Switch id="q-active" checked={active} onCheckedChange={v => set({ active: v })} /><Label htmlFor="q-active">Đang dùng trong trò chơi</Label></div>
    {save.error && <p role="alert" className="text-sm text-bad">{save.error.message}</p>}<Button disabled={save.isPending} className="justify-self-end">Lưu câu hỏi</Button></form>;
}
export function QuestionsTab() {
  const client = useQueryClient(), categories = useCategories(), [page, setPage] = useState(1), [f, setF] = useState({ q: '', category: 'all', difficulty: 'all', active: 'all' }), [editing, setEditing] = useState<AdminQuestion | null | undefined>(undefined);
  const params = new URLSearchParams({ page: String(page) }); for (const [k, v] of Object.entries(f)) if (v && v !== 'all') params.set(k, v);
  const { data, error, refetch } = useQuery({ queryKey: ['admin', 'questions', params.toString()], queryFn: () => api<{ total: number; pages: number; rows: AdminQuestion[] }>(`/admin/questions?${params}`), placeholderData: keepPreviousData });
  const filter = useCallback((patch: Partial<typeof f>) => { setF(x => ({ ...x, ...patch })); setPage(1); }, []), search = useCallback((q: string) => filter({ q }), [filter]);
  const reload = () => { setEditing(undefined); void client.invalidateQueries({ queryKey: ['admin'] }); };
  const remove = useMutation({ mutationFn: (id: number) => api<{ hidden: boolean }>(`/admin/questions/${id}`, { method: 'DELETE' }), onSuccess: r => { toast.success(r.hidden ? 'Câu này đã có người chơi nên được ẩn đi thay vì xóa' : 'Đã xóa câu hỏi'); reload(); }, onError: e => toast.error(e.message) });
  return <><div className="mb-4 flex flex-wrap items-center gap-2"><Search label="Tìm trong đề bài" onSearch={search} /><Pick id="f-cat" hideLabel label="Lọc chủ đề" value={f.category} onChange={v => filter({ category: v })} options={[['all', 'Mọi chủ đề'], ...(categories.data ?? []).map(c => [String(c.id), c.name] as [string, string])]} /><Pick id="f-level" hideLabel label="Lọc độ khó" value={f.difficulty} onChange={v => filter({ difficulty: v })} options={[['all', 'Mọi độ khó'], ...LEVELS]} /><Pick id="f-active" hideLabel label="Lọc trạng thái" value={f.active} onChange={v => filter({ active: v })} options={[['all', 'Mọi trạng thái'], ['true', 'Đang dùng'], ['false', 'Đang ẩn']]} /><Button className="ml-auto" disabled={!categories.data?.length} onClick={() => setEditing(null)}><Plus />Thêm câu hỏi</Button></div>
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={5} /> : !data.rows.length ? <Empty title="Không có câu hỏi nào khớp bộ lọc" /> : <><ul className="panel divide-y">{data.rows.map(q => <li key={q.id} className="flex items-center gap-3 p-3.5"><div className="min-w-0 flex-1"><p className={q.active ? '' : 'text-muted-foreground'}>{q.text}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><DifficultyTag value={q.difficulty} />{q.category.name}<span>Đáp án: {q.options[q.answerIndex]}</span>{!q.active && <span className="text-warn">Đang ẩn</span>}</p></div><Button size="icon" variant="ghost" aria-label="Sửa câu hỏi" onClick={() => setEditing(q)}><Pencil /></Button><Confirm title="Xóa câu hỏi này?" text="Nếu đã có người chơi gặp câu này, hệ thống sẽ ẩn đi để giữ nguyên lịch sử ván đấu." action="Xóa" onConfirm={() => remove.mutate(q.id)}><Button size="icon" variant="ghost" aria-label="Xóa câu hỏi"><Trash2 /></Button></Confirm></li>)}</ul><Pager page={page} pages={data.pages} total={data.total} onPage={setPage} /></>}
    <Dialog open={editing !== undefined} onOpenChange={o => { if (!o) setEditing(undefined); }}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{editing ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</DialogTitle><DialogDescription>Vị trí đáp án được xáo tự động khi người chơi gặp câu này.</DialogDescription></DialogHeader>{editing !== undefined && <QuestionForm value={editing} categories={categories.data ?? []} onDone={reload} />}</DialogContent></Dialog></>;
}
