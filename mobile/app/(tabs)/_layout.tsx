import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabsFor, type TabName } from '../../src/domain/roles.ts';
import { useSession } from '../../src/store.tsx';
import { C, F } from '../../src/theme.ts';
import type { IconName } from '../../src/ui/base.tsx';

const ALL: Record<TabName, { title: string; icon: IconName }> = {
  index: { title: 'Today', icon: 'sun' },
  orders: { title: 'Orders', icon: 'clipboard' },
  quotes: { title: 'Quotes', icon: 'edit-3' },
  floor: { title: 'Workshop', icon: 'layers' },
  me: { title: 'Me', icon: 'user' },
};

export default function TabLayout() {
  const { user } = useSession();
  const { bottom } = useSafeAreaInsets();
  const mine = tabsFor(user);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.ink,
        tabBarInactiveTintColor: C.sub,
        tabBarLabelStyle: { fontFamily: F.bold, fontSize: 12, lineHeight: 17 },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 64 + bottom, paddingTop: 5, paddingBottom: bottom + 5 },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      {(Object.keys(ALL) as TabName[]).map((name) => (
        <Tabs.Protected key={name} guard={mine.includes(name)}>
          <Tabs.Screen
            name={name}
            options={{
              title: ALL[name].title,
              tabBarIcon: ({ focused }) => <Feather name={ALL[name].icon} size={22} color={focused ? C.ink : C.sub} />,
            }}
          />
        </Tabs.Protected>
      ))}
    </Tabs>
  );
}
