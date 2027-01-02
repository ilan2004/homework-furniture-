import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { ROLE_INFO } from '../src/domain/roles.ts';
import { USERS } from '../src/domain/seed.ts';
import type { User } from '../src/domain/types.ts';
import { BUILT_IN_SERVER, useApp } from '../src/store.tsx';
import { C } from '../src/theme.ts';
import { Plinth } from '../src/ui/PieceArt.tsx';
import { Button, Card, Field, s, Screen, T, type IconName } from '../src/ui/base.tsx';

const ICON: Record<User['role'], IconName> = {
  owner: 'bar-chart-2', sales: 'shopping-bag', production: 'layers', worker: 'tool', delivery: 'truck',
};

const Logo = () => (
  <Image source={require('../assets/logo.png')} accessibilityLabel="Homework" style={{ width: 186, height: 36, marginTop: 8, marginBottom: 14 }} resizeMode="contain" />
);

export default function Login() {
  const [demo, setDemo] = useState(false);
  return demo ? <DemoPeople onBack={() => setDemo(false)} /> : <SignIn onDemo={() => setDemo(true)} />;
}

function SignIn({ onDemo }: { onDemo: () => void }) {
  const { connect, server } = useApp();
  const [address, setAddress] = useState(server);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [working, setWorking] = useState(false);
  const [wrong, setWrong] = useState('');

  async function go() {
    if (working) return;
    if (!username.trim() || !password) return setWrong('Enter your username and password.');
    setWorking(true);
    setWrong('');
    const problem = await connect(address, username, password);
    // After success this page is gone.
    if (problem) {
      setWrong(problem);
      setWorking(false);
    }
  }

  return (
    <Screen>
      <Logo />
      <Plinth kind="sofa" spec={{ polish: 'Walnut matt', fabric: 'Olive linen' }} tall={150} />
      <View style={{ marginBottom: 6, marginTop: 10 }}>
        <T v="title">Sign in</T>
        <T v="small">Use the same username and password as ERPNext.</T>
      </View>
      <Card style={{ gap: 16 }}>
        {!BUILT_IN_SERVER && (
          <Field label="ERPNext address" value={address} onChangeText={setAddress} placeholder="erp.example.com" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        )}
        <Field label="Username or email" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
        <View style={{ gap: 8 }}>
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false}
            autoComplete="current-password" textContentType="password" onSubmitEditing={go} returnKeyType="go" />
          <Button kind="soft" icon={shown ? 'eye-off' : 'eye'} label={shown ? 'Hide password' : 'Show password'} onPress={() => setShown(!shown)} />
        </View>
        {!!wrong && <View accessibilityRole="alert"><T v="strong" style={{ color: C.late }}>{wrong}</T></View>}
        <Button big label={working ? 'Signing in…' : 'Sign in'} onPress={go} />
      </Card>
      <T v="small">Forgot it, or no login yet? Ask the office.</T>
      <Button kind="soft" icon="play" label="Try the demo" onPress={onDemo} />
    </Screen>
  );
}

function DemoPeople({ onBack }: { onBack: () => void }) {
  const { enterDemo } = useApp();
  return (
    <Screen>
      <Logo />
      <View style={{ marginBottom: 6 }}>
        <T v="title">Who is using the app?</T>
        <T v="small">This is the demo. All people and orders here are invented.</T>
      </View>
      {USERS.map((u) => (
        <Card key={u.id} onPress={() => enterDemo(u.id)} label={`${u.name}, ${ROLE_INFO[u.role].title}`} style={[s.row, { justifyContent: 'flex-start', gap: 14, paddingVertical: 14 }]}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.bronzeSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name={ICON[u.role]} size={20} color={C.bronze} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="strong">{ROLE_INFO[u.role].title}{u.showroom ? `, ${u.showroom}` : u.stage ? `, ${u.stage.toLowerCase()}` : ''}</T>
            <T v="small">{u.name}. {ROLE_INFO[u.role].job}.</T>
          </View>
        </Card>
      ))}
      <Button kind="soft" icon="arrow-left" label="Back to sign in" onPress={onBack} />
    </Screen>
  );
}
