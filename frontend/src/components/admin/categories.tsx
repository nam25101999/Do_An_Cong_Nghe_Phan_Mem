'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Failed, Icon, Loading } from '../bits';
import { Confirm } from '../confirm';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Pick } from './shared';
import { api } from '@/lib/api';

export interface AdminCategory { id: number; slug: string; name: string; description: string; icon: string; questions: number }
export const useCategories = () => useQuery({ queryKey: ['admin', 'categories'], queryFn: () => api<AdminCategory[]>('/admin/categories') });
const ICONS: [string, string][] = [['brain', 'Bộ não'], ['puzzle', 'Mảnh ghép'], ['calculator', 'Máy tính'], ['eye', 'Con mắt'], ['book', 'Quyển sách'], ['memory', 'Bộ nhớ']];

function CategoryForm({ value, onDone }: { value: AdminCategory | null; onDone: () => void }) {
  const [icon, setIcon] = useState(value?.icon ?? 'brain'), save = useMutation({ mutationFn: (body: object) => api(value ? `/admin/categories/${value.id}` : '/admin/categories', { method: value ? 'PUT' : 'POST', body }), onSuccess: () => { toast.success('Đã lưu chủ đề'); onDone(); } });
  return <form className="grid gap-4" onSubmit={e => { e.preventDefault(); save.mutate({ ...Object.fromEntries(new FormData(e.currentTarget)), icon }); }}><div className="grid gap-1.5"><Label htmlFor="cat-name">Tên chủ đề</Label><Input id="cat-name" name="name" defaultValue={value?.name} maxLength={50} required /></div><div className="grid gap-1.5"><Label htmlFor="cat-desc">Mô tả ngắn</Label><Input id="cat-desc" name="description" defaultValue={value?.description} maxLength={200} /></div><Pick id="cat-icon" label="Biểu tượng" value={icon} onChange={setIcon} options={ICONS} />{save.error && <p role="alert" className="text-sm text-bad">{save.error.message}</p>}<Button disabled={save.isPending} className="justify-self-end">Lưu chủ đề</Button></form>;
}
export function CategoriesTab() {
  const client = useQueryClient(), { data, error, refetch } = useCategories(), [editing, setEditing] = useState<AdminCategory | null | undefined>(undefined);
  const reload = () => { setEditing(undefined); void client.invalidateQueries({ queryKey: ['admin'] }); void client.invalidateQueries({ queryKey: ['categories'] }); };
  const remove = useMutation({ mutationFn: (id: number) => api(`/admin/categories/${id}`, { method: 'DELETE' }), onSuccess: () => { toast.success('Đã xóa chủ đề'); reload(); }, onError: e => toast.error(e.message) });
  return <><div className="mb-4 flex justify-end"><Button onClick={() => setEditing(null)}><Plus />Thêm chủ đề</Button></div>{error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : <ul className="panel divide-y">{data.map(c => <li key={c.id} className="flex items-center gap-4 p-4"><Icon name={c.icon} className="shrink-0 text-violet-soft" /><div className="min-w-0 flex-1"><p className="font-semibold">{c.name}</p><p className="text-sm text-muted-foreground">{c.description}</p></div><span className="text-sm whitespace-nowrap text-muted-foreground">{c.questions} câu</span><Button size="icon" variant="ghost" aria-label={`Sửa ${c.name}`} onClick={() => setEditing(c)}><Pencil /></Button><Confirm title={`Xóa chủ đề ${c.name}?`} text="Chỉ xóa được khi chủ đề không còn câu hỏi nào." action="Xóa" onConfirm={() => remove.mutate(c.id)}><Button size="icon" variant="ghost" aria-label={`Xóa ${c.name}`} disabled={c.questions > 0}><Trash2 /></Button></Confirm></li>)}</ul>}
    <Dialog open={editing !== undefined} onOpenChange={o => { if (!o) setEditing(undefined); }}><DialogContent><DialogHeader><DialogTitle>{editing ? 'Sửa chủ đề' : 'Thêm chủ đề'}</DialogTitle><DialogDescription>Chủ đề có từ 10 câu trở lên mới hiện trong phần chơi đơn.</DialogDescription></DialogHeader>{editing !== undefined && <CategoryForm value={editing} onDone={reload} />}</DialogContent></Dialog></>;
}
