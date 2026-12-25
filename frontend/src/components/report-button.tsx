'use client';
import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { api } from '@/lib/api';
import { REASON } from '@/lib/types';

export function ReportButton({ id, text }: { id: number; text: string }) {
  const [open, setOpen] = useState(false), send = useMutation({ mutationFn: (body: object) => api(`/questions/${id}/report`, { body }), onSuccess: () => { setOpen(false); toast.success('Cảm ơn bạn, quản trị viên sẽ xem lại câu này'); } });
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="ghost" size="sm" className="ml-auto text-muted-foreground"><Flag />Báo lỗi câu này</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Báo lỗi câu hỏi</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); send.mutate(Object.fromEntries(new FormData(e.currentTarget))); }}><fieldset className="grid gap-1"><legend className="mb-1 text-sm font-medium">Câu này bị gì?</legend>{Object.entries(REASON).map(([value, label]) => <label key={value} className="flex min-h-10 items-center gap-2.5"><input type="radio" name="reason" value={value} required className="size-4.5 accent-primary" />{label}</label>)}</fieldset><div className="grid gap-1.5"><Label htmlFor="report-note">Ghi chú (không bắt buộc)</Label><Textarea id="report-note" name="note" maxLength={300} /></div>{send.error && <p role="alert" className="text-sm text-bad">{send.error.message}</p>}<Button disabled={send.isPending} className="justify-self-end">Gửi báo lỗi</Button></form></DialogContent></Dialog>;
}
