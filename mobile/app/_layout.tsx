import { Cabin_700Bold } from '@expo-google-fonts/cabin/700Bold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { can } from '../src/domain/roles.ts';
import { AppProvider, useApp } from '../src/store.tsx';
import { C, F } from '../src/theme.ts';

SplashScreen.preventAutoHideAsync();

export default function Root() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Pages />
        <Saving />
        <Notice />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Pages() {
  const { ready, user } = useApp();
  const [loaded, error] = useFonts({
    Cabin_700Bold, InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold,
  });
  const show = ready && (loaded || !!error);
  useEffect(() => {
    if (show) SplashScreen.hideAsync();
  }, [show]);
  if (!show) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      {/* A role cannot open another role's page, even from a link. */}
      <Stack.Protected guard={!!user && user.role !== 'worker' && user.role !== 'delivery'}>
        <Stack.Screen name="order/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!!user && can(user, 'deliver')}>
        <Stack.Screen name="delivery/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!!user && can(user, 'quote')}>
        <Stack.Screen name="quote/new" />
        <Stack.Screen name="quote/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

/** Covers the page while ERPNext answers, so a step cannot be tapped twice. */
function Saving() {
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

function Notice() {
  const { notice } = useApp();
  const { top } = useSafeAreaInsets();
  if (!notice) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: top + 10, left: 16, right: 16, alignItems: 'center' }}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={{ backgroundColor: notice.bad ? C.late : C.ink, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 18, maxWidth: 560 }}>
        <Text style={{ color: '#fff', fontFamily: F.bold, fontSize: 16, lineHeight: 22 }}>{notice.text}</Text>
      </View>
    </View>
  );
}
