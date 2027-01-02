import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { day } from '../../src/domain/rules.ts';
import type { Method } from '../../src/domain/types.ts';
import { rupees, shortDate } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { Button, Card, Chip, Chips, Empty, Fact, Field, Screen, T } from '../../src/ui/base.tsx';
import { SpecList } from '../../src/ui/parts.tsx';
import { METHODS } from '../../src/ui/PayForm.tsx';
import { PieceArt } from '../../src/ui/PieceArt.tsx';

const LEAD_DAYS = [15, 30, 45, 60];

export default function QuotePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quotes, act } = useSession();
  const router = useRouter();
  const quote = quotes.find((q) => q.id === id);
  const [lead, setLead] = useState(45);
  const [method, setMethod] = useState<Method>('UPI');
  const [advance, setAdvance] = useState(quote ? String(Math.round(quote.total / 2)) : '');
  if (!quote) return <Screen back><Empty icon="search" title="Quotation not found" hint="It may belong to another showroom." /></Screen>;
  const promised = day(new Date(), lead);

  return (
    <Screen back title={quote.customer} sub={`${quote.id} · ${shortDate(quote.date)}`}>
      <Card style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}><PieceArt kind={quote.kind} spec={quote.spec} width={200} /></View>
        <T v="head">{quote.qty > 1 ? `${quote.qty} × ` : ''}{quote.item}</T>
        <SpecList kind={quote.kind} spec={quote.spec} />
      </Card>
      <Card>
        <Fact label="Total with GST" value={rupees(quote.total)} strong />
        <Fact label="Phone" value={quote.phone} />
        {!!(quote.address || quote.city) && <Fact label="Address" value={[quote.address, quote.city].filter(Boolean).join(', ')} />}
      </Card>
      {quote.orderId ? (
        <Button label={`Open order ${quote.orderId}`} icon="arrow-right" onPress={() => router.replace(`/order/${quote.orderId}`)} />
      ) : (
        <Card>
          <T v="head">Customer said yes</T>
          <T v="strong">Delivery promise</T>
          <Chips>{LEAD_DAYS.map((n) => <Chip key={n} label={`${n} days`} on={n === lead} onPress={() => setLead(n)} />)}</Chips>
          <T v="small">We promise {shortDate(promised)}.</T>
          <Field label="Advance received (₹)" value={advance} onChangeText={(x) => setAdvance(x.replace(/\D/g, ''))} keyboardType="number-pad" />
          <Chips>{METHODS.map((m) => <Chip key={m} label={m} on={m === method} onPress={() => setMethod(m)} />)}</Chips>
          <Button label="Make it an order" icon="check"
            onPress={() => act({ type: 'confirm', quoteId: quote.id, promised, advance: Number(advance) || 0, method }, 'Order created. Production can see it now.') && router.replace('/')} />
        </Card>
      )}
    </Screen>
  );
}
