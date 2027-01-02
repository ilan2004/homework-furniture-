import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { allMade, byUrgency, status, type Job } from '../domain/rules.ts';
import { dueText } from '../format.ts';
import { useSession } from '../store.tsx';
import { STATUS_TONE } from '../theme.ts';
import { Button, Card, Empty, s, Screen, Section, T, Tag } from '../ui/base.tsx';
import { OrderCard, SpecList } from '../ui/parts.tsx';
import { Plinth } from '../ui/PieceArt.tsx';
import { MeButton } from './Hello.tsx';

export function ProductionHome() {
  const { orders, today, user, act } = useSession();
  const router = useRouter();
  const open = orders.filter((o) => !o.delivered).sort(byUrgency(today));
  const pieces: Job[] = open.flatMap((order) => order.lines.map((line) => ({ order, line })));
  const stuck = pieces.filter((j) => j.line.problem);
  const unplanned = pieces.filter((j) => !j.line.released);
  const noTruck = open.filter((o) => allMade(o) && !o.delivery);
  const clear = !stuck.length && !unplanned.length && !noTruck.length;

  return (
    <Screen title={`Hello, ${user.name}`} sub={`${stuck.length + unplanned.length + noTruck.length} things waiting for you`} right={<MeButton />}>
      {clear && <Card><Empty icon="check-circle" title="All clear" hint="Problems, new orders and finished orders show up here." /></Card>}

      {stuck.length > 0 && (
        <Section title="Work has stopped" count={stuck.length}>
          {stuck.map(({ order, line }) => (
            <Card key={line.id}>
              <PieceHead order={order} line={line} />
              <Tag tone="late" icon="alert-triangle" label={`${line.problem!.by}, ${line.problem!.stage}: ${line.problem!.text}`} />
              <Button label="Problem cleared" icon="check" onPress={() => act({ type: 'resolve', orderId: order.id, lineId: line.id }, 'Work can go on')} />
            </Card>
          ))}
        </Section>
      )}

      {unplanned.length > 0 && (
        <Section title="Send to workshop" count={unplanned.length}>
          {unplanned.map(({ order, line }) => (
            <Card key={line.id}>
              <PieceHead order={order} line={line} />
              <SpecList kind={line.kind} spec={line.spec} />
              <Button label="Send to workshop" icon="arrow-right" onPress={() => act({ type: 'release', orderId: order.id, lineId: line.id }, 'Sent to the workshop')} />
            </Card>
          ))}
        </Section>
      )}

      {noTruck.length > 0 && (
        <Section title="Book the truck" count={noTruck.length}>
          {noTruck.map((o) => (
            <View key={o.id} style={{ gap: 8 }}>
              <OrderCard order={o} />
              <Button label={`Choose a day for ${o.customer}`} icon="truck" kind="soft" onPress={() => router.push(`/order/${o.id}`)} />
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}

export function PieceHead({ order, line }: Job) {
  const { today } = useSession();
  return (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <Plinth kind={line.kind} spec={line.spec} size={76} />
      <View style={{ flex: 1, gap: 4 }}>
        <T v="head">{line.qty > 1 ? `${line.qty} × ` : ''}{line.item}</T>
        <View style={[s.row, { justifyContent: 'flex-start', flexWrap: 'wrap', gap: 8 }]}>
          <T v="small">{order.customer}</T>
          <Tag label={dueText(today, order.promised)} tone={STATUS_TONE[status(order, today)]} />
        </View>
      </View>
    </View>
  );
}
