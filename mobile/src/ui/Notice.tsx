import Feather from '@expo/vector-icons/Feather';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../store.tsx';
import { C, F } from '../theme.ts';

/** Covers the page while ERPNext answers, so a step cannot be tapped twice. */
export function Saving() {
  const { busy } = useApp();
  if (!busy) return null;
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Saving" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(237,239,238,0.6)', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ backgroundColor: C.ink, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ActivityIndicator color="#fff" />
        <Text style={{ color: '#fff', fontFamily: F.bold, fontSize: 16 }}>Saving</Text>
      </View>
    </View>
  );
}

/** Short message at the top. `fresh` leaves out a message that was already there, for use inside a sheet. */
export function Notice({ fresh }: { fresh?: boolean }) {
  const { notice: latest } = useApp();
  const [old] = useState(fresh ? latest?.id : undefined);
  const notice = latest && latest.id !== old ? latest : undefined;
  const { top } = useSafeAreaInsets();
  const drop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!notice) return;
    drop.setValue(0);
    Animated.spring(drop, { toValue: 1, useNativeDriver: Platform.OS !== 'web', speed: 18, bounciness: 7 }).start();
  }, [notice, drop]);
  if (!notice) return null;
  return (
    <Animated.View pointerEvents="none" style={{ opacity: drop, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }], position: 'absolute', top: top + 10, left: 16, right: 16, alignItems: 'center' }}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={{ backgroundColor: notice.bad ? C.late : C.ink, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 18, maxWidth: 560, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Feather name={notice.bad ? 'alert-circle' : 'check-circle'} size={19} color={notice.bad ? '#fff' : C.gold} />
        <Text style={{ color: '#fff', fontFamily: F.bold, fontSize: 16, lineHeight: 22, flexShrink: 1 }}>{notice.text}</Text>
      </View>
    </Animated.View>
  );
}
