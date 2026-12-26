'use client';
import { BarChart3, BookOpen, Flag, Server, Shapes, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { CategoriesTab } from '@/components/admin/categories';
import { QuestionsTab } from '@/components/admin/questions';
import { ReportsTab } from '@/components/admin/reports';
import { StatsTab } from '@/components/admin/stats';
import { SystemTab } from '@/components/admin/system';
import { TournamentsTab } from '@/components/admin/tournaments';
import { UsersTab } from '@/components/admin/users';
import { Empty, PageHead } from '@/components/bits';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/lib/use-me';

const TABS = [['stats', 'Thống kê', StatsTab, BarChart3], ['questions', 'Câu hỏi', QuestionsTab, BookOpen], ['reports', 'Báo lỗi', ReportsTab, Flag], ['categories', 'Chủ đề', CategoriesTab, Shapes], ['users', 'Người chơi', UsersTab, Users], ['tournaments', 'Giải đấu', TournamentsTab, Trophy], ['system', 'Hệ thống', SystemTab, Server]] as const;
export default function AdminPage() {
  const me = useMe().data!, [tab, setTab] = useState('stats');
  // Chỉ là lớp giao diện; quyền thật được máy chủ kiểm tra ở mọi yêu cầu.
  if (me.role !== 'ADMIN') return <Empty title="Trang này chỉ dành cho quản trị viên" />;
  return <><PageHead title="Quản trị" /><Tabs value={tab} onValueChange={setTab}><div className="mb-5 overflow-x-auto overflow-y-hidden"><TabsList>{TABS.map(([key, label, , I]) => <TabsTrigger key={key} value={key}><I aria-hidden />{label}</TabsTrigger>)}</TabsList></div>{TABS.map(([key, , Tab]) => <TabsContent key={key} value={key}><Tab /></TabsContent>)}</Tabs></>;
}
