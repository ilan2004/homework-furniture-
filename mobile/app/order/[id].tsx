import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { can } from '../../src/domain/roles.ts';
import { allMade, balance, currentStage, day, paid, plusDays, stageLabel, status } from '../../src/domain/rules.ts';
import type { Order } from '../../src/domain/types.ts';
import { dueText, rupees, shortDate, whatsapp, where } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { STATUS_TONE } from '../../src/theme.ts';
import { Button, Card, Chip, Chips, Empty, Fact, Rule, s, Screen, T, Tag } from '../../src/ui/base.tsx';
import { SpecList, StageTrack } from '../../src/ui/parts.tsx';
import { PayForm } from '../../src/ui/PayForm.tsx';
import { PieceArt } from '../../src/ui/PieceArt.tsx';

/** Plain words for the customer. The sales person reads it in WhatsApp before sending. */
function updateMessage(order: Order, today: string): string {
  const where = order.lines
    .map((l) => `${l.item}: ${l.released ? (currentStage(l) ? `in ${stageLabel(l).toLowerCase()}` : 'ready') : 'starting soon'}`)
    .join('\n');
  const when = order.delivery
    ? `Delivery is booked for ${shortDate(order.delivery.date)}.`
    : status(order, today) === 'Late'
      ? 'We are sorry for the delay. We will confirm your new delivery date shortly.'
      : `Promised date: ${shortDate(order.promised)}.`;
  return `Hello ${order.customer}, an update on your Homework order.\n\n${where}\n\n${when}`;
}

export default function OrderPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, user, today, act, tell, catalog } = useSession();
  const [paying, setPaying] = useState(false);
  const [chosen, setChosen] = useState<string>();
  const order = orders.find((o) => o.id === id);
  if (!order) return <Screen back><Empty icon="search" title="Order not found" hint="It may belong to another showroom." /></Screen>;

  const state = status(order, today);
  const due = balance(order);
  const open = (url: string) => Linking.openURL(url).catch(() => tell('This phone could not open that.', true));
  const days = [0, 1, 2, 3, 4, 5].map((n) => plusDays(today, n));
  const crew = catalog.crews.find((c) => c.id === (chosen ?? order.delivery?.crewId)) ?? catalog.crews[0];

  return (
    <Screen back title={order.customer} sub={[order.id, order.city, order.showroom && `${order.showroom} showroom`].filter(Boolean).join(' · ')}>
      <View style={[s.row, { justifyContent: 'flex-start', flexWrap: 'wrap' }]}>
        <Tag label={state} tone={STATUS_TONE[state]} />
        {!order.delivered && <T v="strong">{dueText(today, order.promised)}, {shortDate(order.promised)}</T>}
      </View>

      {order.delivered && <Card><Fact label="Received by" value={order.delivered.receivedBy} strong /><Fact label="Delivered" value={shortDate(day(new Date(order.delivered.at)))} /><Fact label="Crew" value={order.delivered.by} /></Card>}

      {order.lines.map((line) => (
        <Card key={line.id} style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <PieceArt kind={line.kind} spec={line.spec} width={104} />
            <View style={{ flex: 1 }}>
              <T v="head">{line.qty > 1 ? `${line.qty} × ` : ''}{line.item}</T>
              <T v="small">{order.delivered ? 'Delivered' : stageLabel(line)}</T>
            </View>
          </View>
          <StageTrack line={line} labels />
          {line.problem && <Tag tone="late" icon="alert-triangle" label={`${line.problem.by}: ${line.problem.text}`} />}
          <SpecList kind={line.kind} spec={line.spec} />
          {can(user, 'planWork') && line.problem && <Button icon="check" label="Problem cleared" onPress={() => act({ type: 'resolve', orderId: order.id, lineId: line.id }, 'Work can go on')} />}
          {can(user, 'planWork') && !line.released && <Button icon="arrow-right" label="Send to workshop" onPress={() => act({ type: 'release', orderId: order.id, lineId: line.id }, 'Sent to the workshop')} />}
        </Card>
      ))}

      {can(user, 'scheduleDelivery') && allMade(order) && !order.delivered && (
        <Card>
          <T v="head">{order.delivery ? `Truck booked for ${shortDate(order.delivery.date)}` : 'Book the truck'}</T>
          {catalog.crews.length > 1 && (
            <Chips>{catalog.crews.map((c) => <Chip key={c.id} label={c.name} on={c.id === crew.id} onPress={() => setChosen(c.id)} />)}</Chips>
          )}
          <T v="small">{crew ? `${crew.name}'s crew. Choose a day.` : 'No delivery crew has a login yet. Ask the office to add one.'}</T>
          <Chips>
            {crew && days.map((d, i) => (
              <Chip key={d} label={i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : shortDate(d)} on={order.delivery?.date === d && order.delivery.crewId === crew.id}
                onPress={() => act({ type: 'schedule', orderId: order.id, date: d, crewId: crew.id }, `Booked for ${shortDate(d)}`)} />
            ))}
          </Chips>
        </Card>
      )}

      {order.total !== undefined && (
        <Card>
          <Fact label="Order total with GST" value={rupees(order.total)} />
          <Fact label="Received" value={rupees(paid(order))} />
          <Rule />
          <Fact label={order.onAccount ? 'Balance, on account' : 'Balance'} value={rupees(due)} strong />
          {can(user, 'takePayment') && due > 0 && (paying
            ? <PayForm order={order} onDone={() => setPaying(false)} />
            : <Button kind="soft" icon="plus" label="Record payment" onPress={() => setPaying(true)} />)}
        </Card>
      )}

      {can(user, 'seeContact') && (
        <Card>
          <Fact label="Phone" value={order.phone || 'Not recorded'} />
          <Fact label="Address" value={where(order) || 'Not recorded'} />
          {!order.delivered && !!order.phone && (
            <Button icon="message-circle" label="Write WhatsApp update"
              onPress={() => open(`https://wa.me/${whatsapp(order.phone)}?text=${encodeURIComponent(updateMessage(order, today))}`)} />
          )}
        </Card>
      )}
    </Screen>
  );
}
