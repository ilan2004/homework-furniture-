import { useState } from 'react';
import { balance } from '../domain/rules.ts';
import type { Method, Order } from '../domain/types.ts';
import { rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { Button, Chip, Chips, Field } from './base.tsx';

export const METHODS: Method[] = ['UPI', 'Cash', 'Card', 'Bank'];

/** Records money already received. It does not charge anyone. */
export function PayForm({ order, onDone, quick }: { order: Order; onDone?: () => void; /** Offer half as well as all. */ quick?: boolean }) {
  const { act, t } = useSession();
  const all = Math.ceil(balance(order));
  const half = Math.ceil(all / 2);
  const [amount, setAmount] = useState(String(all));
  const [method, setMethod] = useState<Method>('UPI');
  const value = Number(amount) || 0;
  return (
    <>
      <Field label={t('amount')} value={amount} onChangeText={(x) => setAmount(x.replace(/\D/g, ''))} keyboardType="number-pad" style={{ fontSize: 24, lineHeight: 30, minHeight: 64 }} />
      {quick && (
        <Chips>
          <Chip label={`All, ${rupees(all)}`} on={value === all} onPress={() => setAmount(String(all))} />
          <Chip label={`Half, ${rupees(half)}`} on={value === half && half !== all} onPress={() => setAmount(String(half))} />
        </Chips>
      )}
      <Chips>{METHODS.map((m) => <Chip key={m} label={m} on={m === method} onPress={() => setMethod(m)} />)}</Chips>
      <Button big label={t('takePayment')} icon="check"
        onPress={async () => (await act({ type: 'pay', orderId: order.id, amount: value, method }, `${rupees(value)} ✓`)) && onDone?.()} />
    </>
  );
}
