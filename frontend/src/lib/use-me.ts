'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { Me } from './types';

const KEY = ['me'];
export const useMe = () => useQuery({ queryKey: KEY, queryFn: () => api<{ user: Me | null }>('/auth/me').then(r => r.user) });
export function useSetMe() {
  const client = useQueryClient();
  // Đổi tài khoản thì bỏ hết dữ liệu của người trước.
  return (user: Me | null) => { client.removeQueries({ predicate: q => q.queryKey[0] !== KEY[0] }); client.setQueryData(KEY, user); };
}
