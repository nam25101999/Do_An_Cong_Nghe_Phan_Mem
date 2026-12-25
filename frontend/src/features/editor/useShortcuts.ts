import { useEffect } from 'react';
import { useEditor } from './model/store';

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const editor = useEditor.getState();
      if (!editor.plan || editor.dragging || document.querySelector('dialog[open]') || (e.target as Element).matches('input, select')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return editor.undo(); }
      if (e.ctrlKey || e.metaKey || e.altKey || (!editor.selectedId && !editor.openingId)) return;
      const arrow = ARROWS[e.key];
      if (arrow) {
        if (editor.view === 'walk') return; // phím mũi tên dùng để đi lại
        e.preventDefault(); editor.move(...arrow);
      }
      else if (e.key === 'Delete' || e.key === 'Backspace') editor.remove();
      else if (e.key.toLowerCase() === 'r') editor.rotate();
      else if (e.key === 'Escape') editor.select(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
