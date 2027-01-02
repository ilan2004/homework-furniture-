import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { can } from '../../src/domain/roles.ts';
import { allMade, balance, currentStage, paid, plusDays, stageLabel, status } from '../../src/domain/rules.ts';
import type { Order } from '../../src/domain/types.ts';
import { dueText, rupees, shortDate, whatsapp, where } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { C, STATUS_TONE } from '../../src/theme.ts';
import { Button, Card, Chip, Chips, Empty, Fact, IconButton, s, Screen, T, Tag } from '../../src/ui/base.tsx';
import { Journey } from '../../src/ui/Journey.tsx';
import { SpecList, StageTrack } from '../../src/ui/parts.tsx';
import { PayForm } from '../../src/ui/PayForm.tsx';
import { Plinth } from '../../src/ui/PieceArt.tsx';
import { Sheet } from '../../src/ui/Sheet.tsx';

/** Plain words for the customer. The sales person reads it in WhatsApp before sending. */
function updateMessage(order: Order, today: string): string {
  const made = order.lines
    .map((l) => `${l.item}: ${l.released ? (currentStage(l) ? `in ${stageLabel(l).toLowerCase()}` : 'ready') : 'starting soon'}`)
    .join('\n');
  const when = order.delivery
    ? `Delivery is booked for ${shortDate(order.delivery.date)}.`
    : status(order, today) === 'Late'
      ? 'We are sorry for the delay. We will confirm your new delivery date shortly.'
      : `Promised date: ${shortDate(order.promised)}.`;
  return `Hello ${order.customer}, an update on your Homework order.\n\n${made}\n\n${when}`;
}

export default function OrderPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, user, today, act, tell, catalog } = useSession();
  const [sheet, setSheet] = useState<'pay' | 'truck'>();
  const [chosen, setChosen] = useState<string>();
  const order = orders.find((o) => o.id === id);
  if (!order) return <Screen back><Empty icon="search" title="Order not found" hint="It may belong to another showroom." /></Screen>;

  const state = status(order, today);
  const due = balance(order);
  const open = (url: string) => Linking.openURL(url).catch(() => tell('This phone could not open that.', true));
  const days = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => plusDays(today, n));
  const crew = catalog.crews.find((c) => c.id === (chosen ?? order.delivery?.crewId)) ?? catalog.crews[0];

  const canPay = can(user, 'takePayment') && due > 0;
  const canBook = can(user, 'scheduleDelivery') && allMade(order) && !order.delivered;
  const canCall = can(user, 'seeContact') && !!order.phone;
  // The likely next step sits by the thumb; the rest of the page is for reading.
  const footer = (canPay || canBook || canCall) && !(order.delivered && !canPay) ? (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {canCall && <IconButton icon="phone" label="Call customer" onPress={() => open(`tel:${order.phone.replace(/\s/g, '')}`)} />}
      {canCall && <IconButton icon="message-circle" label="Write WhatsApp update" onPress={() => open(`https://wa.me/${whatsapp(order.phone)}?text=${encodeURIComponent(updateMessage(order, today))}`)} />}
      {canBook && <Button style={{ flex: 1, paddingHorizontal: 10 }} kind={order.delivery && canPay ? 'soft' : 'main'} icon="truck" label={order.delivery ? 'Change truck' : 'Book truck'} onPress={() => setSheet('truck')} />}
      {canPay && <Button style={{ flex: 1, paddingHorizontal: 10 }} kind={canBook && !order.delivery ? 'soft' : 'main'} icon="plus" label="Payment" onPress={() => setSheet('pay')} />}
    </View>
  ) : undefined;

  return (
    <Screen back title={order.customer} sub={[order.id, order.city, order.showroom && `${order.showroom} showroom`].filter(Boolean).join(' · ')} footer={footer}>
      <View style={[s.row, { justifyContent: 'flex-start', flexWrap: 'wrap' }]}>
        <Tag label={state} tone={STATUS_TONE[state]} />
        {!order.delivered && <T v="strong">{dueText(today, order.promised)}, {shortDate(order.promised)}</T>}
        {order.delivery && !order.delivered && <Tag tone="ready" icon="truck" label={shortDate(order.delivery.date)} />}
      </View>

      {order.total !== undefined && (
        <Card style={{ gap: 14 }}>
          <View style={s.row}>
            <View>
              <T v="small">{due ? (order.onAccount ? 'Balance, on account' : 'Balance') : 'Balance'}</T>
              <T v="title" style={{ fontSize: 28, lineHeight: 34 }}>{due ? rupees(due) : 'Fully paid'}</T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T v="small">Order total with GST</T>
              <T v="strong">{rupees(order.total)}</T>
            </View>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: C.goodSoft, overflow: 'hidden' }} accessible accessibilityLabel={`Received ${rupees(paid(order))}`}>
            <View style={{ height: 10, width: `${Math.min(100, (paid(order) / (order.total || 1)) * 100)}%`, backgroundColor: C.good }} />
          </View>
          <T v="small">{rupees(paid(order))} received</T>
        </Card>
      )}

      {order.lines.map((line) => (
        <Card key={line.id} style={{ gap: 16, padding: 10, paddingBottom: 18 }}>
          <Plinth kind={line.kind} spec={line.spec} tall={order.lines.length > 1 ? 132 : 178} />
          <View style={{ paddingHorizontal: 8, gap: 16 }}>
            <View style={s.row}>
              <T v="head" style={{ flexShrink: 1, fontSize: 21 }}>{line.qty > 1 ? `${line.qty} × ` : ''}{line.item}</T>
              <T v="small">{order.delivered ? 'Delivered' : stageLabel(line)}</T>
            </View>
            {line.released && <StageTrack line={line} labels />}
            {line.problem && <Tag tone="late" icon="alert-triangle" label={`${line.problem.by}: ${line.problem.text}`} />}
            <SpecList kind={line.kind} spec={line.spec} />
            {can(user, 'planWork') && line.problem && <Button icon="check" label="Problem cleared" onPress={() => act({ type: 'resolve', orderId: order.id, lineId: line.id }, 'Work can go on')} />}
            {can(user, 'planWork') && !line.released && <Button icon="arrow-right" label="Send to workshop" onPress={() => act({ type: 'release', orderId: order.id, lineId: line.id }, 'Sent to the workshop')} />}
          </View>
        </Card>
      ))}

      <Journey order={order} />

      {can(user, 'seeContact') && (
        <Card>
          <T v="head">Customer</T>
          <Fact label="Phone" value={order.phone || 'Not recorded'} />
          <Fact label="Address" value={where(order) || 'Not recorded'} />
        </Card>
      )}

      <Sheet open={sheet === 'pay'} onClose={() => setSheet(undefined)} title="Record payment" sub={`${order.customer}, ${rupees(due)} due`}>
        <PayForm key={due} order={order} quick onDone={() => setSheet(undefined)} />
      </Sheet>
      <Sheet open={sheet === 'truck'} onClose={() => setSheet(undefined)} title={order.delivery ? 'Change the truck' : 'Book the truck'}
        sub={crew ? `${crew.name}'s crew. Choose a day.` : undefined}>
        {catalog.crews.length > 1 && (
          <Chips>{catalog.crews.map((c) => <Chip key={c.id} label={c.name} on={c.id === crew.id} onPress={() => setChosen(c.id)} />)}</Chips>
        )}
        {!crew && <T v="body">No delivery crew has a login yet. Ask the office to add one.</T>}
        <Chips>
          {crew && days.map((d, i) => (
            <Chip key={d} label={i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : shortDate(d)} on={order.delivery?.date === d && order.delivery.crewId === crew.id}
              onPress={async () => (await act({ type: 'schedule', orderId: order.id, date: d, crewId: crew.id }, `Booked for ${shortDate(d)}`)) && setSheet(undefined)} />
          ))}
        </Chips>
      </Sheet>
    </Screen>
  );
}
