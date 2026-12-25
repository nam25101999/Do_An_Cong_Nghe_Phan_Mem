'use client';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { Game } from '@/lib/types';

export function useStartGame() {
  const router = useRouter();
  return useMutation({ mutationFn: (body: { mode: Game['mode']; category?: string | null; difficulty?: string | null }) => api<Game>('/games', { body }), onSuccess: g => router.push(`/game/${g.id}`), onError: e => toast.error(e.message) });
}
