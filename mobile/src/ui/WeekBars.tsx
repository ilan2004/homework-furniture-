import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Week } from '../domain/types.ts';
import { plusDays } from '../domain/rules.ts';
import { lakhs, shortDate } from '../format.ts';
import { C, F } from '../theme.ts';
import { T } from './base.tsx';

const HEIGHT = 76;

/** Money received per week, drawn on the ink panel. Tap a week to read it; this week is picked at first. */
export function WeekBars({ weeks }: { weeks: Week[] }) {
  const [picked, setPicked] = useState(weeks.length - 1);
  const top = Math.max(...weeks.map((w) => w.amount), 1);
  const now = weeks[picked];
  const name = picked === weeks.length - 1 ? 'this week' : `${shortDate(now.week)} to ${shortDate(plusDays(now.week, 6))}`;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <T v="small" style={{ color: C.onInk }}>Received {name}</T>
        <T v="head" style={{ color: '#fff' }}>{lakhs(now.amount)}</T>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weeks.map((w, i) => (
          <Pressable key={w.week} accessibilityRole="button" accessibilityLabel={`Week of ${shortDate(w.week)}, ${lakhs(w.amount)}`} accessibilityState={{ selected: i === picked }}
            onPress={() => setPicked(i)} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            <View style={{ height: HEIGHT, width: '100%', alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 1, borderBottomColor: '#57504F' }}>
              <View style={{ width: 22, height: w.amount ? Math.max(4, (w.amount / top) * HEIGHT) : 0, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: i === picked ? C.gold : '#85704A' }} />
            </View>
            <T v="small" style={{ fontSize: 12, lineHeight: 16, color: i === picked ? '#fff' : C.onInk, fontFamily: i === picked ? F.bold : F.body }}>{shortDate(w.week)}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
