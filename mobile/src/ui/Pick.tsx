import Feather from '@expo/vector-icons/Feather';
import { View } from 'react-native';
import type { Product } from '../domain/types.ts';
import { rupees } from '../format.ts';
import { C, F, tint } from '../theme.ts';
import { buzz } from './buzz.ts';
import { Press, Slide, T } from './base.tsx';
import { PieceArt } from './PieceArt.tsx';

const ring = (on: boolean) => ({ borderWidth: 2, borderColor: on ? C.ink : 'transparent' });

/** Products as pictures, drawn in the fabric and polish chosen so far. */
export function PickProduct({ products, code, look, onPick }: {
  products: Product[]; code: string; look: { polish: string; fabric?: string }; onPick: (p: Product) => void;
}) {
  return (
    <Slide>
      {products.map((p) => {
        const on = p.code === code;
        return (
          <Press key={p.code} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} accessibilityLabel={p.name}
            onPress={() => { buzz('tap'); onPick(p); }}
            style={[{ width: 138, borderRadius: 18, padding: 10, gap: 6, backgroundColor: C.card }, ring(on)]}>
            <View style={{ alignItems: 'center', paddingVertical: 4 }}><PieceArt kind={p.kind} spec={look} width={96} /></View>
            <T v="strong" lines={2} style={{ fontSize: 15, lineHeight: 19, minHeight: 38 }}>{p.name}</T>
            <T v="small" style={{ fontSize: 13 }}>{rupees(p.price)}</T>
          </Press>
        );
      })}
    </Slide>
  );
}

/** Swatches as cards, like the sample book on the showroom table. */
export function PickSwatch({ range, value, onPick }: { range: Record<string, string>; value: string; onPick: (name: string) => void }) {
  return (
    <Slide>
      {Object.entries(range).map(([name, hex]) => {
        const on = name === value;
        return (
          <Press key={name} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} accessibilityLabel={name}
            onPress={() => { buzz('tap'); onPick(name); }} style={{ width: 84, gap: 6 }}>
            <View style={[{ borderRadius: 18, padding: 3 }, ring(on)]}>
              <View style={{ height: 62, borderRadius: 13, backgroundColor: hex, alignItems: 'flex-end', justifyContent: 'flex-end', padding: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' }}>
                {on && <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Feather name="check" size={14} color={C.ink} /></View>}
              </View>
            </View>
            <T v="small" lines={2} style={{ fontSize: 13, lineHeight: 16, textAlign: 'center', color: on ? C.ink : C.sub, fontFamily: on ? F.bold : F.body }}>{name}</T>
          </Press>
        );
      })}
    </Slide>
  );
}

export function Stepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const step = (label: string, icon: 'minus' | 'plus', next: number, off: boolean) => (
    <Press accessibilityLabel={label} disabled={off} give={0.9} onPress={() => { buzz('tap'); onChange(next); }}
      style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.4 : 1 }}>
      <Feather name={icon} size={20} color={C.ink} />
    </Press>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: tint('#231F20', 0.9), borderRadius: 27, padding: 4 }}>
      {step('One less', 'minus', value - 1, value <= 1)}
      <T v="head" style={{ minWidth: 40, textAlign: 'center' }}>{value}</T>
      {step('One more', 'plus', value + 1, value >= 999)}
    </View>
  );
}
