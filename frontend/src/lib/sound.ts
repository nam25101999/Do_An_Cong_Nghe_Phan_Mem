// Âm thanh tạo bằng Web Audio, không cần tải file. Người chơi tắt được trong Cài đặt.
const KEY = 'brain-arena:am-thanh';
let context: AudioContext | null = null;
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'tat'; } catch { return true; } };
export const setSound = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'bat' : 'tat'); } catch { /* trình duyệt chặn lưu trữ */ } };
const TUNES = { right: [660, 880], wrong: [220, 165], win: [523, 659, 784, 1047], lose: [392, 330, 262], start: [440, 440, 880] };
export function play(name: keyof typeof TUNES) {
  if (!soundOn()) return;
  try {
    const c = context ??= new AudioContext(); void c.resume();
    TUNES[name].forEach((f, i) => { const at = c.currentTime + i * 0.11, o = c.createOscillator(), g = c.createGain(); o.type = name === 'wrong' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.09, at + 0.01); g.gain.exponentialRampToValueAtTime(0.001, at + 0.18); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.2); });
  } catch { /* không có âm thanh vẫn chơi được */ }
}
