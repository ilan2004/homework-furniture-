import type { Place } from '../domain/types.ts';
import { Chip, Chips, Field, T } from './base.tsx';

const NEAR = ['Kerala', 'Karnataka', 'Tamil Nadu'];

export const emptyPlace = (showroom: string): Place => ({
  line: '', city: '', pincode: '', state: showroom === 'Bangalore' ? 'Karnataka' : 'Kerala',
});
export const isStarted = (p: Place) => !!(p.line.trim() || p.city.trim() || p.pincode);

export function PlaceFields({ value, onChange }: { value: Place; onChange: (place: Place) => void }) {
  const set = (change: Partial<Place>) => onChange({ ...value, ...change });
  const other = !NEAR.includes(value.state);
  return (
    <>
      <Field label="Delivery address" value={value.line} onChangeText={(line) => set({ line })} multiline />
      <Field label="Town or city" value={value.city} onChangeText={(city) => set({ city })} autoCapitalize="words" />
      <Field label="PIN code" value={value.pincode} onChangeText={(x) => set({ pincode: x.replace(/\D/g, '').slice(0, 6) })} keyboardType="number-pad" />
      <T v="strong">State</T>
      <Chips>
        {NEAR.map((name) => <Chip key={name} label={name} on={name === value.state} onPress={() => set({ state: name })} />)}
        <Chip label="Other" on={other} onPress={() => set({ state: '' })} />
      </Chips>
      {other && <Field label="State name" value={value.state} onChangeText={(state) => set({ state })} autoCapitalize="words" />}
    </>
  );
}
