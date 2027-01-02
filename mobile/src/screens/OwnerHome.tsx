import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { balance, byUrgency, status } from '../domain/rules.ts';
import type { Status } from '../domain/types.ts';
import { lakhs, rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { C, F, STATUS_TONE, TONE } from '../theme.ts';
import { Card, Empty, Press, s, Screen, Section, T } from '../ui/base.tsx';
import { OrderCard } from '../ui/parts.tsx';
import { WeekBars } from '../ui/WeekBars.tsx';
import { MeButton } from './Hello.tsx';

const SHOWN: Status[] = ['Late', 'At Risk', 'Ready', 'On Track'];

export function OwnerHome() {
  const { orders, today, user, catalog, collected } = useSession();
  const router = useRouter();
  const open = orders.filter((o) => !o.delivered);
  const rooms = open.some((o) => !o.showroom) ? [...catalog.showrooms, ''] : catalog.showrooms;
  const due = (room?: string) =>
    open.filter((o) => room === undefined || o.showroom === room).reduce((n, o) => n + balance(o), 0);
  const most = Math.max(...rooms.map(due), 1);
  const attention = open
    .filter((o) => status(o, today) === 'Late' || o.lines.some((l) => l.problem))
    .sort(byUrgency(today));

  return (
    <Screen title={`Hello, ${user.name}`} sub={`${open.length} open orders in all showrooms`} right={<MeButton />}>
      <Card style={{ backgroundColor: C.ink, borderRadius: 26, padding: 20, gap: 22 }}>
        <View>
          <T v="small" style={{ color: C.onInk }}>Still to collect</T>
          <T v="title" style={{ fontSize: 44, lineHeight: 52, color: '#fff' }}>{lakhs(due())}</T>
        </View>
        {collected && <WeekBars weeks={collected} />}
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {SHOWN.map((st) => {
          const [text, fill] = TONE[STATUS_TONE[st]];
          const n = open.filter((o) => status(o, today) === st).length;
          return (
            <Press key={st} accessibilityLabel={`${n} ${st}`} give={0.94}
              onPress={() => router.navigate({ pathname: '/orders', params: { show: st } })}
              style={{ flex: 1, backgroundColor: fill, borderRadius: 18, paddingVertical: 14, alignItems: 'center' }}>
              <T style={{ fontFamily: F.head, fontSize: 28, lineHeight: 34, color: text }}>{n}</T>
              <T v="small" style={{ color: text, fontFamily: F.bold, fontSize: 13 }}>{st}</T>
            </Press>
          );
        })}
      </View>

      <Section title="Needs your attention" count={attention.length}>
        {attention.map((o) => <OrderCard key={o.id} order={o} />)}
        {!attention.length && <Card><Empty icon="check-circle" title="Nothing late or stuck" hint="Late orders and workshop problems show up here." /></Card>}
      </Section>

      <Section title="To collect, by showroom">
        <Card style={{ gap: 16 }}>
          {rooms.map((room) => (
            <View key={room} style={{ gap: 7 }}>
              <View style={s.row}>
                <T v="body">{room || 'No showroom set'}</T>
                <T v="strong">{rupees(due(room))}</T>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: C.bronzeSoft }}>
                <View style={{ height: 8, borderRadius: 4, width: `${(due(room) / most) * 100}%`, backgroundColor: C.bronze }} />
              </View>
            </View>
          ))}
        </Card>
      </Section>
    </Screen>
  );
}
