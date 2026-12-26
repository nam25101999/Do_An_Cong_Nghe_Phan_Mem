import { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { TIERS, tierIndex } from '@/lib/rank';
import { color } from '@/lib/theme';

// Huy hiệu hạng: khiên sáu cạnh theo màu bậc, bậc càng cao càng nhiều vạch.
export function RankBadge({ tier, size = 28 }: { tier: string; size?: number }) {
  const id = useId().replace(/\W/g, ''), i = tierIndex(tier), t = TIERS[i]!;
  return <Svg viewBox="0 0 48 48" width={size} height={size}><Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.light} /><Stop offset="1" stopColor={t.dark} /></LinearGradient></Defs>
    <Path d="M24 1 44 12.500v23L24 47 4 35.500v-23z" fill={`url(#${id})`} /><Path d="M24 7 39 15.600v16.800L24 41 9 32.400V15.600z" fill={color.deep} />
    {Array.from({ length: Math.floor(i / 2) + 1 }, (_, k) => <Path key={k} d={`M15 ${21 + k * 7}l9-7 9 7v5l-9-7-9 7z`} fill={`url(#${id})`} />)}</Svg>;
}
