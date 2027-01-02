import Feather from '@expo/vector-icons/Feather';
import { Image, View } from 'react-native';
import { ROLE_INFO } from '../src/domain/roles.ts';
import { USERS } from '../src/domain/seed.ts';
import type { User } from '../src/domain/types.ts';
import { useApp } from '../src/store.tsx';
import { C } from '../src/theme.ts';
import { Card, s, Screen, T, type IconName } from '../src/ui/base.tsx';

const ICON: Record<User['role'], IconName> = {
  owner: 'bar-chart-2', sales: 'shopping-bag', production: 'layers', worker: 'tool', delivery: 'truck',
};

/** Demo sign-in: pick a person. Becomes an ERPNext login once the app is connected. */
export default function Login() {
  const { signIn } = useApp();
  return (
    <Screen>
      <Image source={require('../assets/logo.png')} accessibilityLabel="Homework" style={{ width: 186, height: 36, marginTop: 8, marginBottom: 14 }} resizeMode="contain" />
      <View style={{ marginBottom: 6 }}>
        <T v="title">Who is using the app?</T>
        <T v="small">Demo sign-in. All people and orders here are invented.</T>
      </View>
      {USERS.map((u) => (
        <Card key={u.id} onPress={() => signIn(u.id)} label={`${u.name}, ${ROLE_INFO[u.role].title}`} style={[s.row, { justifyContent: 'flex-start', gap: 14, paddingVertical: 14 }]}>
          <View style={{ width: 44, height: 44, borderRadius: 11, backgroundColor: C.bronzeSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name={ICON[u.role]} size={20} color={C.bronze} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="strong">{ROLE_INFO[u.role].title}{u.showroom ? `, ${u.showroom}` : u.stage ? `, ${u.stage.toLowerCase()}` : ''}</T>
            <T v="small">{u.name}. {ROLE_INFO[u.role].job}.</T>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
