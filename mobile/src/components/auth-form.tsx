import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, type TextInputProps } from 'react-native';
import { Screen } from './bits';
import { Logo } from './logo';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Text } from './ui/text';
import { ApiError, signIn } from '@/lib/api';
import { color, font, space } from '@/lib/theme';
import { useSetMe } from '@/lib/use-me';

const plain: TextInputProps = { autoCapitalize: 'none', autoCorrect: false };
const FIELDS: Record<'displayName' | 'username' | 'email' | 'password', { label: string; hint?: string; input: TextInputProps }> = {
  displayName: { label: 'Tên hiển thị', input: { autoComplete: 'name', maxLength: 40 } }, username: { label: 'Tên đăng nhập', hint: '3 đến 20 chữ thường, số hoặc dấu gạch dưới', input: { ...plain, autoComplete: 'username-new', maxLength: 20 } },
  email: { label: 'Email', input: { ...plain, autoComplete: 'email', keyboardType: 'email-address' } }, password: { label: 'Mật khẩu', hint: 'Ít nhất 8 ký tự', input: { ...plain, secureTextEntry: true, maxLength: 128 } },
};
// Đăng nhập xong thì _layout tự chuyển vào trong, ở đây không phải điều hướng.
export function AuthPage({ register = false }: { register?: boolean }) {
  const [form, setForm] = useState({ displayName: '', username: '', email: '', password: '' }), setMe = useSetMe();
  const submit = useMutation({ mutationFn: () => signIn(register ? '/auth/register' : '/auth/login', register ? form : { email: form.email, password: form.password }), onSuccess: setMe });
  const names = register ? ['displayName', 'username', 'email', 'password'] as const : ['email', 'password'] as const, field = submit.error instanceof ApiError ? submit.error.field : undefined;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}><Screen contentStyle={styles.page}><Logo />
    <Card tone="neon" style={styles.card}><Text variant="hero">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</Text>
      {names.map(name => { const f = FIELDS[name]; return <Input key={name} label={f.label} hint={register ? f.hint : undefined} invalid={field === name} value={form[name]} onChangeText={v => setForm(s => ({ ...s, [name]: v }))} {...f.input} {...(name === 'password' && { autoComplete: register ? 'new-password' as const : 'current-password' as const, onSubmitEditing: () => submit.mutate() })} />; })}
      {submit.error && <Text accessibilityRole="alert" tone="bad">{submit.error.message}</Text>}
      <Button busy={submit.isPending} onPress={() => submit.mutate()}>{register ? 'Tạo tài khoản' : 'Đăng nhập'}</Button>
      <Link replace href={register ? '/login' : '/register'} style={styles.link}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Tạo tài khoản'}</Link>
      {!register && <Text variant="small" tone="muted" center>Quên mật khẩu? Nhờ quản trị viên cấp mật khẩu tạm, rồi đổi lại trong Cài đặt.</Text>}</Card></Screen></KeyboardAvoidingView>;
}
const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: color.background }, page: { flexGrow: 1, justifyContent: 'center', maxWidth: 480 }, card: { padding: space.xl, gap: space.lg }, link: { color: color.violet, fontFamily: font.bold, fontSize: 15, textAlign: 'center', paddingVertical: space.md } });
