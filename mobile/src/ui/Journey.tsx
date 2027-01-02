import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { View } from 'react-native';
import { journey, type Step } from '../domain/rules.ts';
import type { Order } from '../domain/types.ts';
import { moment } from '../format.ts';
import { useSession } from '../store.tsx';
import { C, TONE, type Tone } from '../theme.ts';
import { Button, Card, T, type IconName } from './base.tsx';

const LOOK: Record<Step['kind'], [IconName, Tone]> = {
  order: ['file-text', 'bronze'], work: ['tool', 'bronze'], money: ['credit-card', 'good'],
  problem: ['alert-triangle', 'late'], truck: ['truck', 'ready'], done: ['check', 'good'],
};
const SHORT = 4;

/** What has happened to this order, newest first. */
export function Journey({ order }: { order: Order }) {
  const { today } = useSession();
  const [all, setAll] = useState(false);
  const steps = journey(order);
  if (!steps.length) return null;
  const list = all ? steps : steps.slice(0, SHORT);
  return (
    <Card style={{ gap: 0 }}>
      <T v="head" style={{ marginBottom: 12 }}>What has happened</T>
      {list.map((st, i) => {
        const [icon, tone] = LOOK[st.kind];
        return (
          <View key={`${st.at}${st.what}${i}`} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: TONE[tone][1], alignItems: 'center', justifyContent: 'center' }}>
                <Feather name={icon} size={15} color={TONE[tone][0]} />
              </View>
              {i < list.length - 1 && <View style={{ width: 2, flex: 1, minHeight: 12, backgroundColor: C.line }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: 16 }}>
              <T v="strong">{st.what}</T>
              <T v="small">{moment(st.at, today)}{st.by ? `, ${st.by}` : ''}</T>
            </View>
          </View>
        );
      })}
      {steps.length > SHORT && <Button kind="plain" label={all ? 'Show less' : `Show all ${steps.length}`} onPress={() => setAll(!all)} />}
    </Card>
  );
}
