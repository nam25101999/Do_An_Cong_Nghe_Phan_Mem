import { create } from 'zustand';

const useToast = create<{ message: string; visible: boolean }>(() => ({ message: '', visible: false }));
let timer: ReturnType<typeof setTimeout>;

export function toast(message: string) {
  clearTimeout(timer);
  useToast.setState({ message, visible: true });
  timer = setTimeout(() => useToast.setState({ visible: false }), 2800);
}

export function Toaster() {
  const { message, visible } = useToast();
  return <div id="toast" role="status" className={visible ? 'show' : ''}>{message}</div>;
}
