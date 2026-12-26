import Link from 'next/link';
import { Backdrop } from '@/components/particles';
import { Button } from '@/components/ui/button';

export default function NotFound() { return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><Backdrop tone="var(--primary)" /><p aria-hidden className="font-display text-[11rem] leading-none font-extrabold text-neon">404</p><h1 className="title text-5xl sm:text-7xl">Không có trang này</h1><p className="text-muted-foreground">Đường dẫn bị sai hoặc trang đã được chuyển đi.</p><Button asChild variant="cta" size="xl"><Link href="/">Về trang chủ</Link></Button></main>; }
