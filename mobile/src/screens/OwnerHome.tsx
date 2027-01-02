import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { balance, byUrgency, status } from '../domain/rules.ts';
import type { Showroom, Status } from '../domain/types.ts';
import { lakhs, rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { C, F, STATUS_TONE, TONE } from '../theme.ts';
import { Card, Empty, Fact, Rule, Screen, Section, T } from '../ui/base.tsx';
import { OrderCard } from '../ui/parts.tsx';

const SHOWN: Status[] = ['Late', 'At Risk', 'Ready', 'On Track'];
const SHOWROOMS: Showroom[] = ['Calicut', 'Kochi', 'Bangalore'];

export function OwnerHome() {
  const { orders, today, user } = useSession();
  const router = useRouter();
  const open = orders.filter((o) => !o.delivered);
  const due = (room?: Showroom) =>
    open.filter((o) => !room || o.showroom === room).reduce((n, o) => n + balance(o), 0);
  const attention = open
    .filter((o) => status(o, today) === 'Late' || o.lines.some((l) => l.problem))
    .sort(byUrgency(today));

  return (
    <Screen title={`Hello, ${user.name}`} sub={`${open.length} open orders across three showrooms`}>
      <Card style={{ gap: 16 }}>
        <View>
          <T v="small">Still to collect</T>
          <T v="title" style={{ fontSize: 38, lineHeight: 46 }}>{lakhs(due())}</T>
        </View>
        <Rule />
        <View style={{ gap: 6 }}>
          {SHOWROOMS.map((room) => <Fact key={room} label={room} value={rupees(due(room))} strong />)}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {SHOWN.map((st) => {
          const [text, fill] = TONE[STATUS_TONE[st]];
          const n = open.filter((o) => status(o, today) === st).length;
          return (
            <Pressable key={st} accessibilityRole="button" accessibilityLabel={`${n} ${st}`}
              onPress={() => router.navigate({ pathname: '/orders', params: { show: st } })}
              style={({ pressed }) => ({ flex: 1, backgroundColor: fill, borderRadius: 12, paddingVertical: 12, alignItems: 'center', opacity: pressed ? 0.65 : 1 })}>
              <T style={{ fontFamily: F.head, fontSize: 26, lineHeight: 32, color: text }}>{n}</T>
              <T v="small" style={{ color: text, fontFamily: F.bold, fontSize: 13 }}>{st}</T>
            </Pressable>
          );
        })}
      </View>

      <Section title="Needs your attention" count={attention.length}>
        {attention.map((o) => <OrderCard key={o.id} order={o} />)}
        {!attention.length && <Card style={{ backgroundColor: C.card }}><Empty icon="check-circle" title="Nothing late or stuck" hint="Late orders and workshop problems show up here." /></Card>}
      </Section>
    </Screen>
  );
}
