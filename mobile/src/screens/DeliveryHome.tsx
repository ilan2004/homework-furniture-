import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { balance, day, mustCollect } from '../domain/rules.ts';
import type { Order } from '../domain/types.ts';
import { rupees, shortDate, where } from '../format.ts';
import { useSession } from '../store.tsx';
import { Card, Empty, s, Screen, Section, T, Tag } from '../ui/base.tsx';
import { Plinth } from '../ui/PieceArt.tsx';
import { MeButton } from './Hello.tsx';

export function DeliveryHome() {
  const { orders, today, user, t } = useSession();
  const open = orders.filter((o) => !o.delivered).sort((a, b) => a.delivery!.date.localeCompare(b.delivery!.date));
  // A missed drop from yesterday still belongs in today's list.
  const now = open.filter((o) => o.delivery!.date <= today);
  const later = open.filter((o) => o.delivery!.date > today);
  const done = orders.filter((o) => o.delivered && day(new Date(o.delivered.at)) === today);
  return (
    <Screen title={t('today')} sub={`${user.name}, ${shortDate(today)}`} right={<MeButton />}>
      {now.map((o) => <Drop key={o.id} order={o} />)}
      {!now.length && <Card><Empty icon="truck" title={t('noDrops')} hint={t('noDropsHint')} /></Card>}
      {later.length > 0 && <Section title={t('later')} count={later.length}>{later.map((o) => <Drop key={o.id} order={o} />)}</Section>}
      {done.length > 0 && <Section title={t('delivered')} count={done.length}>{done.map((o) => <Drop key={o.id} order={o} />)}</Section>}
    </Screen>
  );
}

function Drop({ order }: { order: Order }) {
  const router = useRouter();
  const { t, today } = useSession();
  return (
    <Card onPress={() => router.push(`/delivery/${order.id}`)} label={`${order.customer}, ${order.city}`}>
      <View style={[s.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <T v="head">{order.customer}</T>
          <T v="small">{where(order)}</T>
        </View>
        {order.delivery!.date !== today && <T v="small">{shortDate(order.delivery!.date)}</T>}
      </View>
      {order.lines.map((l) => (
        <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Plinth kind={l.kind} spec={l.spec} size={60} />
          <T v="strong">{l.qty > 1 ? `${l.qty} × ` : ''}{l.item}</T>
        </View>
      ))}
      {order.delivered
        ? <Tag tone="good" icon="check" label={order.delivered.receivedBy} />
        : mustCollect(order)
          ? <Tag tone="risk" label={`${t('collect')} ${rupees(balance(order))}`} />
          : <Tag tone="good" icon="check" label={order.onAccount ? t('onAccount') : t('paid')} />}
    </Card>
  );
}
