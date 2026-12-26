import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { toast } from '@/lib/toast';
import type { Game } from '@/lib/types';

export function useStartGame() {
  const router = useRouter();
  return useMutation({ mutationFn: (body: { mode: Game['mode']; category?: string | null; difficulty?: string | null }) => api<Game>('/games', { body }), onSuccess: g => router.push(`/game/${g.id}`), onError: e => toast.error(e.message) });
}
