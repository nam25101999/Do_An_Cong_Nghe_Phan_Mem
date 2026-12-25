'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (n: number) => void }) {
  return <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground"><span>{total.toLocaleString('vi-VN')} mục</span><div className="flex items-center gap-2"><Button size="icon" variant="outline" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft /></Button><span>Trang {page} trên {pages}</span><Button size="icon" variant="outline" aria-label="Trang sau" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight /></Button></div></div>;
}
// Chờ người dùng gõ xong mới tìm.
export function Search({ label, onSearch }: { label: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState('');
  useEffect(() => { const t = setTimeout(() => onSearch(text.trim()), 300); return () => clearTimeout(t); }, [text, onSearch]);
  return <Input type="search" aria-label={label} placeholder={label} value={text} onChange={e => setText(e.target.value)} className="h-10 w-full sm:w-72" />;
}
export function Pick({ label, value, onChange, options, hideLabel, id }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hideLabel?: boolean; id: string }) {
  return <div className="grid gap-1.5">{!hideLabel && <Label htmlFor={id}>{label}</Label>}<Select value={value} onValueChange={onChange}><SelectTrigger id={id} aria-label={label} className="h-10! min-w-36"><SelectValue /></SelectTrigger><SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>;
}
