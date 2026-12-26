'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Toaster } from 'sonner';
import { MotionProvider } from '@/components/motion';
import { ApiError } from '@/lib/api';

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status < 500) } } }));
  return <QueryClientProvider client={client}><MotionProvider>{children}</MotionProvider><Toaster theme="dark" position="top-center" richColors closeButton style={{ ['--normal-bg' as string]: 'var(--raised)', ['--normal-border' as string]: 'var(--input)', ['--normal-text' as string]: 'var(--foreground)', ['--border-radius' as string]: '10px', fontFamily: 'inherit' }} /></QueryClientProvider>;
}
