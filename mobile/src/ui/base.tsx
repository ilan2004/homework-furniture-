import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Animated, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock } from '../format.ts';
import { useApp } from '../store.tsx';
import { C, F, TONE, type Tone } from '../theme.ts';
import { buzz } from './buzz.ts';

export type IconName = ComponentProps<typeof Feather>['name'];

const TYPE = {
  title: { fontFamily: F.head, fontSize: 30, lineHeight: 36, color: C.ink },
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

const Springy = Animated.createAnimatedComponent(Pressable);
const native = Platform.OS !== 'web';

/** Anything that can be tapped: it gives a little under the finger. */
export function Press({ style, children, give = 0.97, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; children: ReactNode; give?: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => Animated.spring(scale, { toValue, useNativeDriver: native, speed: 40, bounciness: 4 }).start();
  return (
    <Springy accessibilityRole="button" {...rest} onPressIn={() => to(give)} onPressOut={() => to(1)} style={[style, { transform: [{ scale }] }]}>
      {children}
    </Springy>
  );
}

/** Page frame: optional back bar, scrolling body, optional fixed action area at the bottom. */
export function Screen({ title, sub, back, onBack, right, pinned, footer, children, scroll = true }: {
  title?: string; sub?: string; back?: boolean; onBack?: () => void; right?: ReactNode; /** Stays in view above the scrolling part. */ pinned?: ReactNode; footer?: ReactNode; children: ReactNode; scroll?: boolean;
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
          <Press
            accessibilityLabel="Back"
            style={s.back}
            onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'))}
          >
            <Feather name="arrow-left" size={22} color={C.ink} />
          </Press>
          {pinned && title && <T v="head">{title}</T>}
        </View>
      )}
      {pinned && <View style={s.pinned}>{pinned}</View>}
      <ScrollView
        scrollEnabled={scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={live && user ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={C.ink} /> : undefined}
        contentContainerStyle={[s.body, { paddingTop: back ? 6 : insets.top + 20 }]}
      >
        {title && !pinned && (
          <View style={[s.row, { marginBottom: 6 }]}>
            <View style={{ gap: 2, flexShrink: 1 }}>
              <T v="title">{title}</T>
              {sub && <T v="small">{sub}</T>}
            </View>
            {right}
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
    <Press accessibilityLabel={label} onPress={onPress} give={0.985} style={[s.card, style]}>{children}</Press>
  );
}

export function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 14 }}>
      <View style={[s.row, { justifyContent: 'flex-start', gap: 8 }]}>
        <T v="head">{title}</T>
        {count !== undefined && <View style={s.count}><Text style={{ fontFamily: F.bold, fontSize: 13, color: C.sub }}>{count}</Text></View>}
      </View>
      {children}
    </View>
  );
}

export function Button({ label, onPress, icon, kind = 'main', big, style }: {
  label: string; onPress: () => void; icon?: IconName; kind?: 'main' | 'soft' | 'good' | 'late' | 'plain'; big?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const fill = { main: C.ink, soft: C.card, good: C.good, late: C.lateSoft, plain: 'transparent' }[kind];
  const text = { main: '#fff', soft: C.ink, good: '#fff', late: C.late, plain: C.ink }[kind];
  return (
    <Press accessibilityLabel={label} onPress={onPress}
      style={[s.button, { backgroundColor: fill, minHeight: big ? 64 : 52 }, kind === 'soft' && { borderWidth: 1, borderColor: C.line }, style]}>
      {icon && <Feather name={icon} size={big ? 22 : 18} color={text} />}
      <Text style={{ fontFamily: F.bold, fontSize: big ? 20 : 16, color: text, textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    </Press>
  );
}

/** A round button with only a picture. The label is for screen readers. */
export function IconButton({ icon, label, onPress, dark }: { icon: IconName; label: string; onPress: () => void; dark?: boolean }) {
  return (
    <Press accessibilityLabel={label} onPress={onPress} give={0.92} style={[s.iconButton, dark && { backgroundColor: C.ink, borderColor: C.ink }]}>
      <Feather name={icon} size={21} color={dark ? '#fff' : C.ink} />
    </Press>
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

export function Chip({ label, on, onPress, swatch, large, count }: {
  label: string; on: boolean; onPress: () => void; swatch?: string; large?: boolean; count?: number;
}) {
  return (
    <Press accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => { buzz('tap'); onPress(); }}
      style={[s.chip, large && { minHeight: 60, width: '100%' }, on && s.chipOn]}>
      {swatch && <View style={[s.swatch, { backgroundColor: swatch }]} />}
      <Text style={{ fontFamily: on ? F.bold : F.medium, fontSize: large ? 17 : 15, color: on ? '#fff' : C.ink }}>{label}</Text>
      {count !== undefined && <Text style={{ fontFamily: F.bold, fontSize: 13, color: on ? C.onInk : C.sub }}>{count}</Text>}
    </Press>
  );
}

export const Chips = ({ children }: { children: ReactNode }) => (
  <View accessibilityRole="radiogroup" style={s.chips}>{children}</View>
);

/** One line of choices that slides sideways. It runs to the edge, so a cut-off choice shows there is more. */
export const Slide = ({ children, inset = 16 }: { children: ReactNode; inset?: number }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup"
    style={{ marginHorizontal: -inset, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: inset, paddingVertical: 2, gap: 10 }}>
    {children}
  </ScrollView>
);

/** Person's initial in a circle. */
export const Initial = ({ name, size = 46 }: { name: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.bronze, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontFamily: F.head, fontSize: size * 0.42, color: '#fff' }}>{name.slice(0, 1).toUpperCase()}</Text>
  </View>
);

export function Field({ label, hideLabel, style, ...input }: { label: string; hideLabel?: boolean } & TextInputProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!hideLabel && <T v="strong">{label}</T>}
      <TextInput accessibilityLabel={label} placeholderTextColor="#70736F" {...input}
        onFocus={(e) => { setFocus(true); input.onFocus?.(e); }} onBlur={(e) => { setFocus(false); input.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: C.ink, backgroundColor: C.card }, style]} />
    </View>
  );
}

export function Empty({ icon, title, hint }: { icon: IconName; title: string; hint: string }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Feather name={icon} size={24} color={C.bronze} /></View>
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
  pinned: { paddingHorizontal: 16, paddingBottom: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, width: '100%', maxWidth: 640, alignSelf: 'center' },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  footer: { backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, paddingHorizontal: 16 },
  footerIn: { width: '100%', maxWidth: 608, alignSelf: 'center', gap: 10 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 12 },
  count: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: '#E1E5E3', alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 52, height: 52, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.bronzeSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  button: { borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4, alignSelf: 'flex-start', flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  input: { minHeight: 54, borderRadius: 14, borderWidth: 1.5, borderColor: '#8E9290', backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 11, fontFamily: F.body, fontSize: 16, color: C.ink },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 36, paddingHorizontal: 24 },
});
