import { ROLE_INFO } from '../../src/domain/roles.ts';
import { LANGS } from '../../src/i18n.ts';
import { useSession } from '../../src/store.tsx';
import { C } from '../../src/theme.ts';
import { View } from 'react-native';
import { Button, Card, Chip, Chips, Fact, Initial, Screen, T } from '../../src/ui/base.tsx';

export default function Me() {
  const { user, lang, setLang, signOut, resetDemo, live, server } = useSession();
  const translated = user.role === 'worker' || user.role === 'delivery';
  return (
    <Screen title="Me">
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: C.ink, borderRadius: 26, padding: 20 }}>
        <Initial name={user.name} size={60} />
        <View style={{ flexShrink: 1 }}>
          <T v="title" style={{ color: '#fff', fontSize: 24, lineHeight: 30 }}>{user.name}</T>
          <T v="body" style={{ color: C.onInk }}>{ROLE_INFO[user.role].title}</T>
        </View>
      </Card>
      {(user.showroom || user.stage) && (
        <Card>
          {user.showroom && <Fact label="Showroom" value={user.showroom} strong />}
          {user.stage && <Fact label="Stage" value={user.stage} strong />}
        </Card>
      )}
      {translated && (
        <Card>
          <T v="head">Language</T>
          <Chips>{LANGS.map((l) => <Chip key={l.id} label={l.name} on={l.id === lang} onPress={() => setLang(l.id)} />)}</Chips>
        </Card>
      )}
      {live ? (
        <Card>
          <Fact label="Connected to" value={server.replace(/^https?:\/\//, '')} />
          <T v="small">To change your password, ask the office. Changing it signs this phone out.</T>
        </Card>
      ) : (
        <Card>
          <T v="head">Demo</T>
          <T v="small">Everything is saved on this phone only. Nothing reaches ERPNext.</T>
          <Button kind="soft" icon="refresh-cw" label="Start the demo again" onPress={resetDemo} />
        </Card>
      )}
      <Button kind="soft" icon="log-out" label={live ? 'Sign out' : 'Switch person'} onPress={signOut} />
    </Screen>
  );
}
