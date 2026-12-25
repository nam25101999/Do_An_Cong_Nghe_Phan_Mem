import { Zap } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// compact: màn hình nhỏ chỉ hiện biểu tượng để nhường chỗ cho điều hướng.
export const Logo = ({ href = '/', compact }: { href?: string; compact?: boolean }) => <Link href={href} aria-label="Brain Arena" className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold whitespace-nowrap"><span className="notch grid size-9 place-items-center bg-linear-to-br from-primary to-electric [--n:8px]"><Zap aria-hidden className="size-4.5 fill-current" /></span><span className={cn(compact && 'max-[359px]:hidden md:max-lg:hidden')}>Brain Arena</span></Link>;
