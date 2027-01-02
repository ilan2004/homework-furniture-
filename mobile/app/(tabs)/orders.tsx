import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { byUrgency, status } from '../../src/domain/rules.ts';
import type { Status } from '../../src/domain/types.ts';
import { useSession } from '../../src/store.tsx';
import { Card, Chip, Chips, Empty, Field, Screen } from '../../src/ui/base.tsx';
import { OrderCard } from '../../src/ui/parts.tsx';

const FILTERS: ('Open' | Status)[] = ['Open', 'Late', 'At Risk', 'Ready', 'On Track', 'Delivered'];

export default function Orders() {
  const { orders, today } = useSession();
  const { show } = useLocalSearchParams<{ show?: Status }>();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Open');
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (show && FILTERS.includes(show)) setFilter(show);
  }, [show]);

  const words = search.trim().toLowerCase();
  const list = orders
    .filter((o) => (filter === 'Open' ? !o.delivered : status(o, today) === filter))
    .filter((o) => !words || [o.customer, o.city, o.id, ...o.lines.map((l) => l.item)].join(' ').toLowerCase().includes(words))
    .sort(byUrgency(today));

  return (
    <Screen title="Orders">
      <Field label="Find an order" placeholder="Customer, item or order number" value={search} onChangeText={setSearch} autoCorrect={false} />
      <Chips>{FILTERS.map((f) => <Chip key={f} label={f} on={f === filter} onPress={() => setFilter(f)} />)}</Chips>
      {list.map((o) => <OrderCard key={o.id} order={o} />)}
      {!list.length && <Card><Empty icon="clipboard" title="No orders here" hint={words ? 'Try a shorter word or another filter.' : 'Choose another filter above.'} /></Card>}
    </Screen>
  );
}
