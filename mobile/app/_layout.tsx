import { Cabin_700Bold } from '@expo-google-fonts/cabin/700Bold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { can } from '../src/domain/roles.ts';
import { AppProvider, useApp } from '../src/store.tsx';
import { C } from '../src/theme.ts';
import { Notice, Saving } from '../src/ui/Notice.tsx';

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
