import { useThree } from '@react-three/fiber';
import { EffectComposerContext } from '@react-three/postprocessing';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Plan } from '../editor/model/types';
import { useLoadedModels } from './DetailedModel';
import { useDoors } from './doors';

// Đang chuyển động thì vẽ nhẹ cho mượt. Đứng yên thì vẽ một khung hình thật nét rồi nghỉ, máy không phải chạy liên tục.
export function useRenderQuality(plan: Plan, view: string) {
  const [still, setStill] = useState(false), [pace, setPace] = useState(1);
  const open = useDoors(s => s.open), loaded = useLoadedModels(s => s.count), wake = useRef<(ms?: number) => void>(() => {});

  useEffect(() => {
    let timer = 0;
    const pressed = new Set<string | number>();
    const settle = () => { if (pressed.size) timer = window.setTimeout(settle, 400); else setStill(true); };
    wake.current = (ms = 500) => { setStill(false); clearTimeout(timer); timer = window.setTimeout(settle, ms); };
    const down = (e: PointerEvent) => { pressed.add(e.pointerId); wake.current(); };
    const up = (e: PointerEvent) => { pressed.delete(e.pointerId); wake.current(); };
    const keyDown = (e: KeyboardEvent) => { pressed.add(e.code); wake.current(); };
    const keyUp = (e: KeyboardEvent) => { pressed.delete(e.code); wake.current(); };
    const wheel = () => wake.current(900), clear = () => { pressed.clear(); wake.current(); };
    const events: [string, (e: never) => void][] = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['keydown', keyDown], ['keyup', keyUp], ['wheel', wheel], ['blur', clear], ['resize', clear]];
    // Bắt ở pha đầu để vẫn nhận được khi thành phần khác chặn sự kiện.
    for (const [name, fn] of events) window.addEventListener(name, fn as EventListener, { capture: true, passive: true });
    return () => { clearTimeout(timer); for (const [name, fn] of events) window.removeEventListener(name, fn as EventListener, { capture: true }); };
  }, []);
  useEffect(() => { wake.current(1600); }, [plan, view, open, loaded]); // đủ cho cửa mở hết và ánh sáng phòng chụp lại xong
  return { still, pace, setPace };
}

// Nét gấp đôi điểm ảnh màn hình thường, nhưng không quá 4,5 triệu điểm ảnh.
export const stillDpr = () => Math.min(2, Math.max(1, Math.sqrt(4.5e6 / (window.innerWidth * window.innerHeight))));

// Bóng nắng chỉ đổi khi nhà hoặc cửa đổi, nên không vẽ lại lúc chỉ đi hay xoay góc nhìn.
export function ShadowRefresh({ plan, still }: { plan: Plan; still: boolean }) {
  const { gl } = useThree(), open = useDoors(s => s.open), loaded = useLoadedModels(s => s.count);
  useEffect(() => { gl.shadowMap.autoUpdate = false; return () => { gl.shadowMap.autoUpdate = true; }; }, [gl]);
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    if (still) return;
    const timer = setInterval(() => { gl.shadowMap.needsUpdate = true; }, 100), stop = setTimeout(() => clearInterval(timer), 1600);
    return () => { clearInterval(timer); clearTimeout(stop); };
  }, [gl, plan, open, loaded, still]);
  return null;
}

// Đổi độ nét thì các bước hậu kỳ cũng phải đổi cỡ theo.
export function FitBuffers() {
  const { composer } = useContext(EffectComposerContext), { size, viewport, invalidate } = useThree();
  useLayoutEffect(() => { composer.setSize(size.width, size.height); invalidate(); }, [composer, size, viewport.dpr, invalidate]);
  return null;
}
