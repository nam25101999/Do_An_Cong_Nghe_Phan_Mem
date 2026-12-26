import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/saira-condensed/600.css';
import '@fontsource/saira-condensed/700.css';
import '@fontsource/saira-condensed/800.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'Brain Arena · Đấu trường trí tuệ', template: '%s · Brain Arena' },
  description: 'Giải đố IQ, logic, toán, thị giác, trí nhớ và kiến thức. Chơi một mình hoặc đấu 1v1 theo thời gian thực.',
};
export const viewport: Viewport = { themeColor: '#070816' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi" className="dark"><body><Providers>{children}</Providers></body></html>;
}
