import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock } from '../format.ts';
import { useApp } from '../store.tsx';
import { C, F, TONE, type Tone } from '../theme.ts';

export type IconName = ComponentProps<typeof Feather>['name'];

const TYPE = {
  title: { fontFamily: F.head, fontSize: 28, lineHeight: 34, color: C.ink },
  head: { fontFamily: F.head, fontSize: 19, lineHeight: 25, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  strong: { fontFamily: F.bold, fontSize: 16, lineHeight: 23, color: C.ink },
  small: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.sub },
} satisfies Record<string, TextStyle>;

export function T({ v = 'body', style, children, lines }: {
  v?: keyof typeof TYPE; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number;
}) {
  return (
    <Text style={[TYPE[v], style]} numberOfLines={lines} accessibilityRole={v === 'title' || v === 'head' ? 'header' : undefined}>
      {children}
    </Text>
  );
}

/** Page frame: optional back bar, scrolling body, optional fixed action area at the bottom. */
export function Screen({ title, sub, back, footer, children, scroll = true }: {
  title?: string; sub?: string; back?: boolean; footer?: ReactNode; children: ReactNode; scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { live, user, offlineSince, refresh } = useApp();
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await refresh();
    setPulling(false);
  };
  return (
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {back && (
        <View style={[s.bar, { paddingTop: insets.top }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [s.back, pressed && s.pressed]}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          >
            <Feather name="arrow-left" size={22} color={C.ink} />
          </Pressable>
        </View>
      )}
      <ScrollView
        scrollEnabled={scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={live && user ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={C.ink} /> : undefined}
        contentContainerStyle={[s.body, { paddingTop: back ? 4 : insets.top + 20 }]}
      >
        {title && (
          <View style={{ gap: 2, marginBottom: 4 }}>
            <T v="title">{title}</T>
            {sub && <T v="small">{sub}</T>}
          </View>
        )}
        {!!user && !!offlineSince && <Tag tone="risk" icon="wifi-off" label={`No connection. Showing work from ${clock(offlineSince)}.`} />}
        {children}
      </ScrollView>
      {footer && (
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.footerIn}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, onPress, label, style }: {
  children: ReactNode; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>;
}) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.card, style, pressed && s.pressed]}>
      {children}
    </Pressable>
  );
}

export function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 10 }}>
      <View style={s.row}>
        <T v="head">{title}</T>
        {count !== undefined && <T v="small">{count}</T>}
      </View>
      {children}
    </View>
  );
}

export function Button({ label, onPress, icon, kind = 'main', big, style }: {
  label: string; onPress: () => void; icon?: IconName; kind?: 'main' | 'soft' | 'good' | 'late'; big?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const fill = { main: C.ink, soft: C.card, good: C.good, late: C.lateSoft }[kind];
  const text = { main: '#fff', soft: C.ink, good: '#fff', late: C.late }[kind];
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [
        s.button, { backgroundColor: fill, minHeight: big ? 64 : 50 },
        kind === 'soft' && { borderWidth: 1, borderColor: C.line }, style, pressed && s.pressed,
      ]}>
      {icon && <Feather name={icon} size={big ? 22 : 18} color={text} />}
      <Text style={{ fontFamily: F.bold, fontSize: big ? 20 : 16, color: text, textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, tone = 'plain', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const [text, fill] = TONE[tone];
  return (
    <View style={[s.tag, { backgroundColor: fill }]}>
      {icon && <Feather name={icon} size={13} color={text} />}
      <Text style={{ fontFamily: F.bold, fontSize: 13, lineHeight: 18, color: text, flexShrink: 1 }}>{label}</Text>
    </View>
  );
}

export function Chip({ label, on, onPress, swatch, large }: {
  label: string; on: boolean; onPress: () => void; swatch?: string; large?: boolean;
}) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress}
      style={({ pressed }) => [s.chip, large && { minHeight: 56, width: '100%' }, on && s.chipOn, pressed && s.pressed]}>
      {swatch && <View style={[s.swatch, { backgroundColor: swatch }]} />}
      <Text style={{ fontFamily: on ? F.bold : F.medium, fontSize: large ? 17 : 15, color: on ? '#fff' : C.ink }}>{label}</Text>
    </Pressable>
  );
}

export const Chips = ({ children }: { children: ReactNode }) => (
  <View accessibilityRole="radiogroup" style={s.chips}>{children}</View>
);

export function Field({ label, style, ...input }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <T v="strong">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor="#767977" {...input} style={[s.input, style]} />
    </View>
  );
}

export function Empty({ icon, title, hint }: { icon: IconName; title: string; hint: string }) {
  return (
    <View style={s.empty}>
      <Feather name={icon} size={28} color={C.sub} />
      <T v="head" style={{ textAlign: 'center' }}>{title}</T>
      <T v="small" style={{ textAlign: 'center' }}>{hint}</T>
    </View>
  );
}

export function Fact({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[s.row, { alignItems: 'flex-start' }]}>
      <T v="small" style={{ lineHeight: 23 }}>{label}</T>
      <T v={strong ? 'strong' : 'body'} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</T>
    </View>
  );
}

export const Rule = () => <View style={{ height: 1, backgroundColor: C.line }} />;

export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  body: { padding: 16, paddingBottom: 36, gap: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bar: { paddingHorizontal: 8, width: '100%', maxWidth: 640, alignSelf: 'center' },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  footer: { backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, paddingHorizontal: 16 },
  footerIn: { width: '100%', maxWidth: 608, alignSelf: 'center', gap: 10 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, gap: 12 },
  pressed: { opacity: 0.65 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  button: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start', flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 46, borderRadius: 11, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  swatch: { width: 20, height: 20, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  input: { minHeight: 50, borderRadius: 11, borderWidth: 1, borderColor: '#8E9290', backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 11, fontFamily: F.body, fontSize: 16, color: C.ink },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 36, paddingHorizontal: 24 },
});
