import { Text as Base, type TextProps } from 'react-native';
import { color, font, type Tone } from '@/lib/theme';

const VARIANT = {
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 }, strong: { fontFamily: font.bold, fontSize: 15, lineHeight: 22 }, small: { fontFamily: font.body, fontSize: 13, lineHeight: 19 },
  question: { fontFamily: font.bold, fontSize: 19, lineHeight: 28 }, name: { fontFamily: font.display, fontSize: 19, lineHeight: 25 },
  title: { fontFamily: font.heavy, fontSize: 25, lineHeight: 33 }, hero: { fontFamily: font.heavy, fontSize: 38, lineHeight: 48 }, score: { fontFamily: font.heavy, fontSize: 60, lineHeight: 72 },
} as const;
const HEADINGS = ['title', 'hero'];
export function Text({ variant = 'body', tone = 'text', center, style, ...props }: TextProps & { variant?: keyof typeof VARIANT; tone?: Tone; center?: boolean }) {
  return <Base accessibilityRole={HEADINGS.includes(variant) ? 'header' : undefined} maxFontSizeMultiplier={1.4} {...props} style={[VARIANT[variant], { color: color[tone] }, center && { textAlign: 'center' }, style]} />;
}
