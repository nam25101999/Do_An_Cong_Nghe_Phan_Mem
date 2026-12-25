'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Board, Daily, DayStat, Profile, Unfinished } from './types';

// Các truy vấn dùng ở nhiều trang, để cùng một khóa luôn đi với cùng một địa chỉ.
export const useProfile = (username: string, isMe = false) => useQuery({ queryKey: ['profile', username], queryFn: () => api<Profile>(`/players/${isMe ? 'me' : encodeURIComponent(username)}`), staleTime: 0 });
export const useDaily = () => useQuery({ queryKey: ['daily'], queryFn: () => api<Daily>('/daily'), staleTime: 0 });
export const useBoard = (period: string, refetchInterval?: number) => useQuery({ queryKey: ['board', period], queryFn: () => api<Board>(`/leaderboard?period=${period}`), staleTime: 5000, refetchInterval });
export const useAnalytics = () => useQuery({ queryKey: ['analytics'], queryFn: () => api<{ days: DayStat[] }>('/analytics'), staleTime: 0 });
export const useUnfinished = () => useQuery({ queryKey: ['unfinished'], queryFn: () => api<{ game: Unfinished | null }>('/games/unfinished'), staleTime: 0 });
