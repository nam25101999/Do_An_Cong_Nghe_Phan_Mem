'use client';
import { useState } from 'react';
import { CategoriesTab } from '@/components/admin/categories';
import { QuestionsTab } from '@/components/admin/questions';
import { StatsTab } from '@/components/admin/stats';
import { UsersTab } from '@/components/admin/users';
import { Empty, PageHead } from '@/components/bits';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/lib/use-me';

const TABS = [['stats', 'Thống kê', StatsTab], ['questions', 'Câu hỏi', QuestionsTab], ['categories', 'Chủ đề', CategoriesTab], ['users', 'Người chơi', UsersTab]] as const;
export default function AdminPage() {
  const me = useMe().data!, [tab, setTab] = useState('stats');
  // Chỉ là lớp giao diện; quyền thật được máy chủ kiểm tra ở mọi yêu cầu.
  if (me.role !== 'ADMIN') return <Empty title="Trang này chỉ dành cho quản trị viên" />;
  return <><PageHead title="Quản trị" /><Tabs value={tab} onValueChange={setTab}><div className="mb-5 overflow-x-auto"><TabsList>{TABS.map(([key, label]) => <TabsTrigger key={key} value={key}>{label}</TabsTrigger>)}</TabsList></div>{TABS.map(([key, , Tab]) => <TabsContent key={key} value={key}><Tab /></TabsContent>)}</Tabs></>;
}
