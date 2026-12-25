// Hình minh họa cho từng chế độ, vẽ bằng SVG theo màu của trang.
const base = 'h-24 w-full';
const Art = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 160 96" aria-hidden className={base}>{children}</svg>;
export function DailyArt() {
  return <Art><path d="M46 18h70v58l-10 10H36V28z" fill="var(--raised)" stroke="var(--gold)" strokeWidth="2" /><path d="M36 38h80" stroke="var(--gold)" strokeWidth="2" /><path d="M58 11v14M96 11v14" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x={46 + (i % 4) * 16} y={48 + Math.floor(i / 4) * 16} width="10" height="10" rx="2" fill={i === 5 ? 'var(--gold)' : 'var(--input)'} />)}<path d="m64 69 2.500 2.500 4-5" fill="none" stroke="var(--background)" strokeWidth="2" /></Art>;
}
export function DuelArt() {
  return <Art><path d="M22 22h44l8 8v36H30l-8-8z" fill="color-mix(in srgb, var(--electric) 28%, var(--card))" stroke="var(--electric)" strokeWidth="2" /><path d="M94 30l8-8h36v36l-8 8H94z" fill="color-mix(in srgb, var(--bad) 24%, var(--card))" stroke="var(--bad)" strokeWidth="2" />
    <circle cx="48" cy="40" r="7" fill="var(--electric)" /><path d="M35 60c2-9 24-9 26 0" fill="none" stroke="var(--electric)" strokeWidth="4" strokeLinecap="round" /><circle cx="116" cy="40" r="7" fill="var(--bad)" /><path d="M103 60c2-9 24-9 26 0" fill="none" stroke="var(--bad)" strokeWidth="4" strokeLinecap="round" />
    <path d="M88 10 72 50h12l-8 34 18-42H82z" fill="var(--gold)" /></Art>;
}
export function EndlessArt() {
  const heart = 'M0 5C-3-3-14-1-11 8-9 14-3 18 0 21 3 18 9 14 11 8 14-1 3-3 0 5z';
  return <Art><path d="M20 76c24 0 26-22 46-22s20 14 38 14 20-34 38-34" fill="none" stroke="var(--input)" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />{[[42, 26, 1], [80, 18, 1], [118, 8, 0]].map(([x, y, on], i) => <path key={i} d={heart} transform={`translate(${x} ${y}) scale(1.250)`} fill={on ? 'var(--bad)' : 'transparent'} stroke="var(--bad)" strokeWidth="2" />)}</Art>;
}
export function RoomArt() {
  return <Art>{['B', 'R', 'A', 'I', 'N'].map((c, i) => <g key={i} transform={`translate(${14 + i * 27} ${i % 2 ? 34 : 28})`}><path d="M5 0h19v27l-5 5H0V5z" fill="var(--raised)" stroke={i === 4 ? 'var(--electric)' : 'var(--violet-soft)'} strokeWidth="2" strokeDasharray={i === 4 ? '4 3' : undefined} /><text x="12" y="22" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="Chakra Petch" fill={i === 4 ? 'var(--electric)' : 'var(--foreground)'}>{i === 4 ? '?' : c}</text></g>)}</Art>;
}
// Hình nền khối “Chơi ngay”: một câu đố hình thật, ô còn thiếu nhấp nháy nhẹ.
export function PuzzleArt({ className }: { className?: string }) {
  const S = ['●', '▲', '■', '▲', '■', '●', '■', '●', '?'];
  return <div aria-hidden className={className}><div className="grid -rotate-6 grid-cols-3 gap-2.5">{S.map((c, i) => <span key={i} style={{ animationDelay: `${i * -0.8}s` }} className={`notch grid size-16 animate-float place-items-center text-3xl [--n:9px] ${c === '?' ? 'bg-gold font-display font-bold text-background' : 'bg-white/12 text-white/85'}`}>{c}</span>)}</div></div>;
}
