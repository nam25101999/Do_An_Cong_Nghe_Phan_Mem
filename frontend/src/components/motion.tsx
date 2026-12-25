'use client';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

// Chỉ nạp phần chuyển động cần dùng. Người bật “giảm chuyển động” sẽ không thấy dịch chuyển hay phóng to.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>;
}
// Các khối của trang hiện lần lượt từ trên xuống. order là thứ tự của khối.
export function Reveal({ order = 0, className, children, ...rest }: { order?: number; className?: string; id?: string; children: React.ReactNode }) {
  return <m.div {...rest} className={className} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut', delay: Math.min(order, 5) * 0.05 }}>{children}</m.div>;
}
export { m };
