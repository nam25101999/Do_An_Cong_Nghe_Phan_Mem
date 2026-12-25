import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() { return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><h1 className="text-3xl font-bold">Không có trang này</h1><p className="text-muted-foreground">Đường dẫn bị sai hoặc trang đã được chuyển đi.</p><Button asChild><Link href="/">Về trang chủ</Link></Button></main>; }
