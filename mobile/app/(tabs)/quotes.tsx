import { useRouter } from 'expo-router';
import { QuoteCard } from '../../src/screens/QuoteCard.tsx';
import { useSession } from '../../src/store.tsx';
import { Button, Card, Empty, Screen, Section } from '../../src/ui/base.tsx';

export default function Quotes() {
  const { quotes } = useSession();
  const router = useRouter();
  const open = quotes.filter((q) => !q.orderId);
  const won = quotes.filter((q) => q.orderId);
  return (
    <Screen title="Quotations">
      <Button label="New quotation" icon="plus" onPress={() => router.push('/quote/new')} />
      {open.map((q) => <QuoteCard key={q.id} quote={q} />)}
      {!open.length && <Card><Empty icon="edit-3" title="No open quotations" hint="Make one while the customer is in the showroom." /></Card>}
      {won.length > 0 && <Section title="Became orders" count={won.length}>{won.map((q) => <QuoteCard key={q.id} quote={q} />)}</Section>}
    </Screen>
  );
}
