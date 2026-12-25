import { create } from 'zustand';

// Trạng thái mở/đóng chỉ để xem, không lưu vào thiết kế.
export const useDoors = create<{ open: Record<string, boolean>; near: string | null }>(() => ({ open: {}, near: null }));
export const isOpen = (id: string) => !!useDoors.getState().open[id];
export const toggleDoor = (id: string) => useDoors.setState(s => ({ open: { ...s.open, [id]: !s.open[id] } }));
export const setNear = (near: string | null) => { if (useDoors.getState().near !== near) useDoors.setState({ near }); };
