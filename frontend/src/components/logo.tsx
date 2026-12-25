import { Zap } from 'lucide-react';
import Link from 'next/link';

export const Logo = ({ href = '/' }: { href?: string }) => <Link href={href} className="flex items-center gap-2.5 font-display text-lg font-bold whitespace-nowrap"><span className="notch grid size-8 place-items-center bg-primary [--n:7px]"><Zap aria-hidden className="size-4 fill-current" /></span>Brain Arena</Link>;
