'use client';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) { return <main role="alert" className="grid min-h-[60dvh] place-content-center justify-items-center gap-4 p-6 text-center"><h1 className="title text-5xl sm:text-7xl">Trang gặp lỗi</h1><p className="text-muted-foreground">Điểm và tiến độ của bạn vẫn được lưu trên máy chủ.</p><Button variant="cta" size="xl" onClick={reset}>Tải lại trang</Button></main>; }
