import { useEffect, useRef, type ReactNode } from 'react';

// onClose bỏ trống: người dùng phải hoàn thành hộp thoại này.
export function Modal({ label, onClose, children }: { label: string; onClose?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label}
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); onClose?.(); } }}
      onCancel={e => { e.preventDefault(); onClose?.(); }}>
      {children}
    </dialog>
  );
}
