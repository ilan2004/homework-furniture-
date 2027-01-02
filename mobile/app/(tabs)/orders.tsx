import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { byUrgency, status } from '../../src/domain/rules.ts';
import type { Order, Status } from '../../src/domain/types.ts';
import { useSession } from '../../src/store.tsx';
import { C } from '../../src/theme.ts';
import { Card, Chip, Empty, Field, Press, Screen, Slide } from '../../src/ui/base.tsx';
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
  const found = orders.filter((o) => !words || [o.customer, o.phone, o.city, o.id, ...o.lines.map((l) => l.item)].join(' ').toLowerCase().includes(words));
  const fits = (o: Order, f: (typeof FILTERS)[number]) => (f === 'Open' ? !o.delivered : status(o, today) === f);
  const list = found.filter((o) => fits(o, filter)).sort(byUrgency(today));

  return (
    <Screen title="Orders">
      <View>
        <Field hideLabel label="Find an order" placeholder="Customer, item or order number" value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" style={{ paddingLeft: 46, paddingRight: 46, borderColor: 'transparent', borderRadius: 27 }} />
        <Feather name="search" size={19} color={C.sub} style={{ position: 'absolute', left: 17, top: 17, pointerEvents: 'none' }} />
        {!!search && (
          <Press accessibilityLabel="Clear search" onPress={() => setSearch('')} style={{ position: 'absolute', right: 5, top: 5, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="x" size={19} color={C.sub} />
          </Press>
        )}
      </View>
      <Slide>{FILTERS.map((f) => <Chip key={f} label={f} count={found.filter((o) => fits(o, f)).length} on={f === filter} onPress={() => setFilter(f)} />)}</Slide>
      {list.map((o) => <OrderCard key={o.id} order={o} />)}
      {!list.length && <Card><Empty icon="clipboard" title="No orders here" hint={words ? 'Try a shorter word or another filter.' : 'Choose another filter above.'} /></Card>}
    </Screen>
  );
}
