// Nền chung của ứng dụng: hai quầng sáng theo màu của từng khu, vân lục giác và vài hạt sáng trôi rất chậm.
// still: không có hạt sáng. Hạt buộc trình duyệt ghép lại cả màn hình liên tục, nên chỉ dùng ở trang mở đầu.
// Chỉ dùng transform và opacity nên trình duyệt không phải vẽ lại trang.
const DOTS = Array.from({ length: 12 }, (_, i) => ({ left: (i * 37 + 11) % 100, size: 2 + (i % 3), time: 26 + (i * 7) % 22, delay: -((i * 13) % 44), color: ['var(--tone)', 'var(--electric)', 'var(--cyan)'][i % 3] }));
export const Backdrop = ({ tone, second = 'var(--electric)', still }: { tone: string; second?: string; still?: boolean }) => <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" style={{ ['--tone' as string]: tone }}>
  <div className="absolute inset-0" style={{ background: `radial-gradient(58rem 34rem at 8% -10%, color-mix(in srgb, ${tone} 30%, transparent), transparent 70%), radial-gradient(54rem 32rem at 100% 4%, color-mix(in srgb, ${second} 20%, transparent), transparent 70%), radial-gradient(70rem 26rem at 50% 112%, color-mix(in srgb, ${tone} 16%, transparent), transparent 70%)` }} />
  <div className="hexgrid absolute inset-0" />
  {!still && <div className="absolute inset-0 motion-reduce:hidden">{DOTS.map((d, i) => <span key={i} className={`absolute -bottom-2 animate-drift rounded-full ${i > 7 ? 'max-md:hidden' : ''}`} style={{ left: `${d.left}%`, width: d.size, height: d.size, background: d.color, boxShadow: `0 0 8px ${d.color}`, animationDuration: `${d.time}s`, animationDelay: `${d.delay}s` }} />)}</div>}</div>;
