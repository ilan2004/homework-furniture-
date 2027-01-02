import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { plusDays } from '../../src/domain/rules.ts';
import type { Method, Quote } from '../../src/domain/types.ts';
import { rupees, shortDate, whatsapp, where } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { Button, Card, Chip, Chips, Empty, Fact, Field, IconButton, Screen, T } from '../../src/ui/base.tsx';
import { SpecList } from '../../src/ui/parts.tsx';
import { METHODS } from '../../src/ui/PayForm.tsx';
import { Plinth } from '../../src/ui/PieceArt.tsx';
import { emptyPlace, PlaceFields } from '../../src/ui/PlaceFields.tsx';
import { Sheet } from '../../src/ui/Sheet.tsx';

const LEAD_DAYS = [15, 30, 45, 60];

/** The whole quotation in plain words. The sales person reads it in WhatsApp before sending. */
function quoteMessage(quote: Quote): string {
  const lines = quote.lines.map((l) => {
    const look = [l.spec.wood, l.spec.polish, l.spec.fabric, l.spec.size].filter(Boolean).join(', ');
    return `• ${l.qty > 1 ? `${l.qty} × ` : ''}${l.item}${look ? `\n  ${look}` : ''}`;
  });
  return `Hello ${quote.customer}, thank you for visiting Homework. Here is your quotation ${quote.id}.\n\n${lines.join('\n')}\n\nTotal with GST: ${rupees(quote.total)}`;
}

export default function QuotePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quotes, act, today, tell } = useSession();
  const router = useRouter();
  const quote = quotes.find((q) => q.id === id);
  const [deal, setDeal] = useState(false);
  const [lead, setLead] = useState(45);
  const [method, setMethod] = useState<Method>('UPI');
  const [advance, setAdvance] = useState(quote ? String(Math.round(quote.total / 2)) : '');
  const [place, setPlace] = useState(() => emptyPlace(quote?.showroom ?? ''));
  if (!quote) return <Screen back><Empty icon="search" title="Quotation not found" hint="It may belong to another showroom." /></Screen>;
  const promised = plusDays(today, lead);
  const send = () => Linking.openURL(`https://wa.me/${whatsapp(quote.phone)}?text=${encodeURIComponent(quoteMessage(quote))}`)
    .catch(() => tell('This phone could not open WhatsApp.', true));

  async function confirm() {
    const ok = await act({
      type: 'confirm', quoteId: quote!.id, promised, advance: Number(advance) || 0, method, ...(!quote!.address && { address: place }),
    }, 'Order created. Production can see it now.');
    if (!ok) return;
    setDeal(false);
    router.replace('/');
  }

  return (
    <Screen back title={quote.customer} sub={`${quote.id} · ${shortDate(quote.date)}`}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!!quote.phone && <IconButton icon="message-circle" label="Send quotation on WhatsApp" onPress={send} />}
          {quote.orderId
            ? <Button style={{ flex: 1 }} label="Open the order" icon="arrow-right" onPress={() => router.replace(`/order/${quote.orderId}`)} />
            : <Button style={{ flex: 1 }} label="Customer said yes" icon="check" onPress={() => setDeal(true)} />}
        </View>
      }>
      <Card>
        <T v="small">Total with GST</T>
        <T v="title" style={{ marginTop: -8 }}>{rupees(quote.total)}</T>
        <Fact label="Phone" value={quote.phone || 'Not recorded'} />
        {!!quote.address && <Fact label="Address" value={where(quote)} />}
      </Card>
      {quote.lines.map((line, i) => (
        <Card key={i} style={{ gap: 16, padding: 10, paddingBottom: 18 }}>
          <Plinth kind={line.kind} spec={line.spec} tall={quote.lines.length > 1 ? 132 : 178} />
          <View style={{ paddingHorizontal: 8, gap: 16 }}>
            <T v="head" style={{ fontSize: 21 }}>{line.qty > 1 ? `${line.qty} × ` : ''}{line.item}</T>
            <SpecList kind={line.kind} spec={line.spec} />
          </View>
        </Card>
      ))}

      <Sheet open={deal} onClose={() => setDeal(false)} title="Make it an order" sub={`${quote.customer}, ${rupees(quote.total)}`}>
        {!quote.address && <PlaceFields value={place} onChange={setPlace} />}
        <T v="strong">Delivery promise</T>
        <Chips>{LEAD_DAYS.map((n) => <Chip key={n} label={`${n} days`} on={n === lead} onPress={() => setLead(n)} />)}</Chips>
        <T v="small">We promise {shortDate(promised)}.</T>
        <Field label="Advance received (₹)" value={advance} onChangeText={(x) => setAdvance(x.replace(/\D/g, ''))} keyboardType="number-pad" />
        <Chips>{METHODS.map((m) => <Chip key={m} label={m} on={m === method} onPress={() => setMethod(m)} />)}</Chips>
        <Button big label="Create order" icon="check" onPress={confirm} />
      </Sheet>
    </Screen>
  );
}
