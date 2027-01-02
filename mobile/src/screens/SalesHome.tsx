import { useRouter } from 'expo-router';
import { allMade, balance, byUrgency, mustCollect, status } from '../domain/rules.ts';
import { rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { Button, Card, Empty, Fact, Screen, Section } from '../ui/base.tsx';
import { OrderCard } from '../ui/parts.tsx';
import { QuoteCard } from './QuoteCard.tsx';

export function SalesHome() {
  const { orders, quotes, today, user } = useSession();
  const router = useRouter();
  const open = orders.filter((o) => !o.delivered).sort(byUrgency(today));
  const collect = open.filter((o) => allMade(o) && mustCollect(o));
  const tell = open.filter((o) => !collect.includes(o) && ['Late', 'At Risk'].includes(status(o, today)));
  const waiting = quotes.filter((q) => !q.orderId);

  return (
    <Screen title={`Hello, ${user.name}`} sub={`${user.showroom} showroom`}>
      <Button label="New quotation" icon="plus" big onPress={() => router.push('/quote/new')} />
      <Card style={{ gap: 6 }}>
        <Fact label="Open orders" value={String(open.length)} strong />
        <Fact label="Still to collect" value={rupees(open.reduce((n, o) => n + balance(o), 0))} strong />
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
