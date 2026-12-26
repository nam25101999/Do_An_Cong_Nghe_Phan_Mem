export interface Toast { id: string; text: string; tone: 'plain' | 'good' | 'bad'; ms: number; action?: { label: string; run: () => void } }
type Options = Partial<Pick<Toast, 'id' | 'ms' | 'action'>>;
let list: Toast[] = [], count = 0;
const listeners = new Set<() => void>(), emit = () => listeners.forEach(f => f());
const show = (tone: Toast['tone']) => (text: string, o: Options = {}) => { const next = { ms: 4000, ...o, id: o.id ?? String(++count), text, tone }; list = [...list.filter(t => t.id !== next.id), next].slice(-3); emit(); };

// Cách gọi giống sonner bên web: toast('…'), toast.error('…'), toast.dismiss(id).
export const toast = Object.assign(show('plain'), { success: show('good'), error: show('bad'), dismiss: (id: string) => { list = list.filter(t => t.id !== id); emit(); } });
export const toastStore = { subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; }, read: () => list };
