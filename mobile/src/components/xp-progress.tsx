import { View } from 'react-native';
import { Bar } from './bits';
import { Text } from './ui/text';
import { space } from '@/lib/theme';
import { num, type Me } from '@/lib/types';

export const XpProgress = ({ me }: { me: Me }) => <View style={{ gap: space.xs }}><Bar label="Tiến độ lên cấp" value={me.xp - me.levelXp} max={me.nextLevelXp - me.levelXp} /><Text variant="small" tone="muted">Cấp {me.level}, còn {num(me.nextLevelXp - me.xp)} XP nữa lên cấp {me.level + 1}</Text></View>;
