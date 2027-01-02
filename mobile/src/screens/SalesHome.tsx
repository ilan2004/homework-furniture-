import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { allMade, balance, byUrgency, mustCollect, status } from '../domain/rules.ts';
import { lakhs } from '../format.ts';
import { useSession } from '../store.tsx';
import { C } from '../theme.ts';
import { Button, Card, Empty, Screen, Section, T } from '../ui/base.tsx';
import { OrderCard } from '../ui/parts.tsx';
import { MeButton } from './Hello.tsx';
import { QuoteCard } from './QuoteCard.tsx';

export function SalesHome() {
  const { orders, quotes, today, user } = useSession();
  const router = useRouter();
  const open = orders.filter((o) => !o.delivered).sort(byUrgency(today));
  const collect = open.filter((o) => allMade(o) && mustCollect(o));
  const tell = open.filter((o) => !collect.includes(o) && ['Late', 'At Risk'].includes(status(o, today)));
  const waiting = quotes.filter((q) => !q.orderId);
  const numbers = [
    [lakhs(open.reduce((n, o) => n + balance(o), 0)), 'to collect'],
    [String(open.length), open.length === 1 ? 'open order' : 'open orders'],
    [String(waiting.length), waiting.length === 1 ? 'open quote' : 'open quotes'],
  ];

  return (
    <Screen title={`Hello, ${user.name}`} sub={`${user.showroom} showroom`} right={<MeButton />}>
      <Card style={{ backgroundColor: C.ink, borderRadius: 26, padding: 20, gap: 20 }}>
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'space-between' }}>
          {numbers.map(([value, label]) => (
            <View key={label}>
              <T v="title" style={{ color: '#fff', fontSize: 26, lineHeight: 32 }}>{value}</T>
              <T v="small" style={{ color: C.onInk }}>{label}</T>
            </View>
          ))}
        </View>
        <Button label="New quotation" icon="plus" kind="soft" big style={{ borderWidth: 0 }} onPress={() => router.push('/quote/new')} />
      </Card>
      {collect.length > 0 && (
        <Section title="Ready. Collect the balance" count={collect.length}>
          {collect.map((o) => <OrderCard key={o.id} order={o} />)}
        </Section>
      )}
      <Section title="Update these customers" count={tell.length}>
        {tell.map((o) => <OrderCard key={o.id} order={o} />)}
        {!tell.length && <Card><Empty icon="check-circle" title="No late or close orders" hint="Orders due within a week show up here." /></Card>}
      </Section>
      {waiting.length > 0 && (
        <Section title="Quotations to follow up" count={waiting.length}>
          {waiting.map((q) => <QuoteCard key={q.id} quote={q} />)}
        </Section>
      )}
    </Screen>
  );
}
