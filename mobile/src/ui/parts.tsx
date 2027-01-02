import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colourOf } from '../domain/catalog.ts';
import { allMade, balance, currentStage, slowest, stageLabel, status } from '../domain/rules.ts';
import type { Kind, Line, Order, Spec } from '../domain/types.ts';
import { dueText, pieces, rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { C, F, STATUS_TONE } from '../theme.ts';
import { Card, s, T, Tag } from './base.tsx';
import { Plinth } from './PieceArt.tsx';

/** One bar per factory stage: filled when done, outlined where the piece is now. */
export function StageTrack({ line, labels }: { line: Line; labels?: boolean }) {
  const now = line.released ? currentStage(line) : undefined;
  return (
    <View style={{ flexDirection: 'row', gap: 5 }} accessible accessibilityLabel={`Stage: ${stageLabel(line)}`}>
      {line.stages.map((st) => (
        <View key={st.stage} style={{ flex: 1, gap: 5 }}>
          <View
            style={[
              p.bar,
              st.doneAt ? { backgroundColor: C.bronze } : null,
              st === now ? { borderWidth: 2, borderColor: line.problem ? C.late : C.bronze, backgroundColor: C.card } : null,
            ]}
          />
          {labels && (
            <T v="small" lines={1} style={{ fontSize: 11, lineHeight: 15, letterSpacing: -0.1, color: st === now ? C.ink : C.sub }}>
              {st.stage === 'Quality Check' ? 'Check' : st.stage}
            </T>
          )}
        </View>
      ))}
    </View>
  );
}

export function OrderCard({ order }: { order: Order }) {
  const router = useRouter();
  const { today } = useSession();
  const state = status(order, today);
  const due = balance(order);
  const line = slowest(order);
  const many = order.lines.length > 1;
  const problem = order.lines.find((l) => l.problem);
  return (
    <Card onPress={() => router.push(`/order/${order.id}`)} label={`${order.customer}, ${state}`}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Plinth kind={line.kind} spec={line.spec} extra={order.lines.length - 1} />
        <View style={{ flex: 1, gap: 3, justifyContent: 'center' }}>
          <T v="head" lines={1}>{order.customer}</T>
          <T v="small" lines={1}>{pieces(order.lines)}</T>
          <View style={{ marginTop: 4 }}>
            <Tag label={order.delivered ? 'Delivered' : state === 'Ready' ? `Ready, ${dueText(today, order.promised).toLowerCase()}` : dueText(today, order.promised)} tone={STATUS_TONE[state]} />
          </View>
        </View>
      </View>
      {!order.delivered && (
        <View style={{ gap: 7 }}>
          {line.stages.length > 0 && line.released && <StageTrack line={line} />}
          <View style={s.row}>
            <T v="small" lines={1} style={{ flexShrink: 1, color: C.ink }}>{many && !allMade(order) ? `${line.item}: ${stageLabel(line).toLowerCase()}` : stageLabel(line)}</T>
            {order.total !== undefined && <T v="small" style={due && !order.onAccount ? { color: C.ink, fontFamily: F.bold } : undefined}>{due ? `${rupees(due)} ${order.onAccount ? 'on account' : 'due'}` : 'Fully paid'}</T>}
          </View>
        </View>
      )}
      {problem?.problem && <Tag tone="late" icon="alert-triangle" label={`${problem.problem.stage}: ${problem.problem.text}`} />}
    </Card>
  );
}

export function SpecList({ kind, spec }: { kind: Kind; spec: Spec }) {
  const { t, catalog } = useSession();
  const rows: [string, string | undefined, string?][] = [
    [t('fabric'), spec.fabric, colourOf(catalog.fabrics, spec.fabric)],
    [t('polish'), spec.polish, colourOf(catalog.polishes, spec.polish)],
    [t('wood'), spec.wood],
    [t('size'), spec.size],
  ];
  return (
    <View style={{ gap: 10 }}>
      {rows.filter(([, v]) => v).map(([label, value, hex]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[p.swatch, hex ? { backgroundColor: hex } : { borderWidth: 0 }]} />
          <T v="small" style={{ width: 62 }}>{label}</T>
          <T v="strong" style={{ flex: 1 }}>{value}</T>
        </View>
      ))}
      {spec.note && (
        <View style={p.note}>
          <Feather name="alert-circle" size={18} color={C.risk} style={{ marginTop: 3 }} />
          <T v="strong" style={{ flex: 1, color: C.risk }}>{spec.note}</T>
        </View>
      )}
    </View>
  );
}

/** Strokes are kept as SVG paths in a 320 × 150 box. */
export function Signature({ value, onChange, onDrawing }: {
  value: string[]; onChange: (paths: string[]) => void; onDrawing: (on: boolean) => void;
}) {
  const [live, setLive] = useState('');
  const box = useRef({ w: 1, h: 1 });
  // The responder is created once, so it reads current props through this ref.
  const ref = useRef({ live: '', value, onChange, onDrawing });
  ref.current = { ...ref.current, value, onChange, onDrawing };
  const [pan] = useState(() => {
    const point = (x: number, y: number) =>
      `${((x / box.current.w) * 320).toFixed(1)} ${((y / box.current.h) * 150).toFixed(1)}`;
    const end = () => {
      const r = ref.current;
      if (r.live.includes('L')) r.onChange([...r.value, r.live]);
      r.live = '';
      setLive('');
      r.onDrawing(false);
    };
    let origin = { x: 0, y: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        origin = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
        ref.current.live = `M${point(origin.x, origin.y)}`;
        ref.current.onDrawing(true);
      },
      onPanResponderMove: (_, g) => {
        ref.current.live += ` L${point(origin.x + g.dx, origin.y + g.dy)}`;
        setLive(ref.current.live);
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  });
  return (
    <View
      {...pan.panHandlers}
      testID="signature"
      accessibilityLabel="Signature area"
      onLayout={(e) => (box.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[p.sign, { touchAction: 'none', userSelect: 'none' } as object]}
    >
      <SignatureView paths={live ? [...value, live] : value} />
    </View>
  );
}

export const SignatureView = ({ paths }: { paths: string[] }) => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 320 150" preserveAspectRatio="none">
      {paths.map((d, i) => (
        <Path key={i} d={d} stroke={C.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  </View>
);

export const p = StyleSheet.create({
  bar: { height: 7, borderRadius: 4, backgroundColor: C.line },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  note: { flexDirection: 'row', gap: 10, backgroundColor: C.riskSoft, borderRadius: 14, padding: 14 },
  sign: { height: 170, borderRadius: 16, borderWidth: 1, borderColor: '#8E9290', backgroundColor: C.card, overflow: 'hidden' },
});
