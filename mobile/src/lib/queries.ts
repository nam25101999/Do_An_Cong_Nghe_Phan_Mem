import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Achievement, Board, Category, Daily, Frame, HistoryItem, Profile, Tournament, TournamentRow, Unfinished } from './types';

// Khóa truy vấn trùng với web để dễ đối chiếu.
export const useProfile = (username: string, isMe = false) => useQuery({ queryKey: ['profile', username], queryFn: () => api<Profile>(`/players/${isMe ? 'me' : encodeURIComponent(username)}`), staleTime: 0 });
export const useDaily = () => useQuery({ queryKey: ['daily'], queryFn: () => api<Daily>('/daily'), staleTime: 0 });
export const useBoard = (period: string, friends: boolean) => useQuery({ queryKey: ['board', period, friends], queryFn: () => api<Board>(`/leaderboard?period=${period}&friends=${friends ? 1 : 0}`), staleTime: 5000 });
export const useUnfinished = () => useQuery({ queryKey: ['unfinished'], queryFn: () => api<{ game: Unfinished | null }>('/games/unfinished'), staleTime: 0 });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
export const useHistory = () => useQuery({ queryKey: ['history'], queryFn: () => api<HistoryItem[]>('/history'), staleTime: 0 });
export const useAchievements = () => useQuery({ queryKey: ['achievements'], queryFn: () => api<Achievement[]>('/achievements'), staleTime: 0 });
export const useFrames = () => useQuery({ queryKey: ['frames'], queryFn: () => api<Frame[]>('/frames'), staleTime: 0 });
export const useTournaments = () => useQuery({ queryKey: ['tournaments'], queryFn: () => api<TournamentRow[]>('/tournaments'), staleTime: 0, refetchInterval: 15_000 });
export const useTournament = (id: string) => useQuery({ queryKey: ['tournament', id], queryFn: () => api<Tournament>(`/tournaments/${id}`), staleTime: 0, refetchInterval: q => (['OPEN', 'RUNNING'].includes(q.state.data?.status ?? '') ? 4000 : false) });
