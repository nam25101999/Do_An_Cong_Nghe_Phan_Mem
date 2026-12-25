import { create } from 'zustand';
import { ApiError, api, type User } from '../../api/client';
import { toast } from '../../shared/toast';
import { useEditor } from '../editor/model/store';

export type AccountDialog = 'login' | 'name' | 'designs' | null;

interface AccountState {
  user: User | null;
  dialog: AccountDialog;
  saving: boolean;
  afterLogin: 'save' | 'designs' | null; // việc đang làm dở khi được yêu cầu đăng nhập
  init(): Promise<void>;
  show(dialog: AccountDialog): void;
  loggedIn(user: User): void;
  logout(): Promise<void>;
  save(newName?: string): Promise<void>;
}

export const messageOf = (err: unknown) => (err instanceof ApiError ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');

export const useAccount = create<AccountState>()((set, get) => ({
  user: null, dialog: null, saving: false, afterLogin: null,

  // Không có máy chủ thì vẫn vẽ được, chỉ không lưu lên tài khoản được.
  init: async () => { set({ user: await api.me().catch(() => null) }); },
  show: dialog => {
    if (dialog === 'designs' && !get().user) set({ dialog: 'login', afterLogin: 'designs' });
    else set({ dialog, afterLogin: null });
  },
  loggedIn: user => {
    const next = get().afterLogin;
    set({ user, afterLogin: null, dialog: next === 'designs' ? 'designs' : null });
    if (next === 'save') void get().save();
  },
  logout: async () => {
    try {
      await api.logout();
      set({ user: null, dialog: null });
      useEditor.getState().detachRemote();
      toast('Đã đăng xuất');
    } catch (err) { toast(messageOf(err)); }
  },
  save: async newName => {
    const { plan, remote, markSaved, detachRemote } = useEditor.getState();
    if (!plan || get().saving) return;
    if (!get().user) return set({ dialog: 'login', afterLogin: 'save' });
    const name = newName ?? remote.name;
    if (!remote.id && !newName) return set({ dialog: 'name' });
    set({ saving: true });
    try {
      const design = remote.id ? await api.updateDesign(remote.id, name, plan) : await api.createDesign(name, plan);
      markSaved(design.id, design.name, plan);
      set({ dialog: null });
      toast(`Đã lưu "${design.name}"`);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 401) set({ user: null, dialog: 'login', afterLogin: 'save' });
      else if (status === 404 && remote.id) { detachRemote(); set({ dialog: 'name' }); } // bản cũ đã bị xóa, lưu thành bản mới
      else toast(messageOf(err));
    } finally { set({ saving: false }); }
  },
}));
