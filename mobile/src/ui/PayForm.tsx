import { useState } from 'react';
import { balance } from '../domain/rules.ts';
import type { Method, Order } from '../domain/types.ts';
import { rupees } from '../format.ts';
import { useSession } from '../store.tsx';
import { Button, Chip, Chips, Field } from './base.tsx';

export const METHODS: Method[] = ['UPI', 'Cash', 'Card', 'Bank'];

/** Records money already received. It does not charge anyone. */
export function PayForm({ order, onDone }: { order: Order; onDone?: () => void }) {
  const { act, t } = useSession();
  const [amount, setAmount] = useState(String(Math.ceil(balance(order))));
  const [method, setMethod] = useState<Method>('UPI');
  const value = Number(amount) || 0;
  return (
    <>
      <Field label={t('amount')} value={amount} onChangeText={(x) => setAmount(x.replace(/\D/g, ''))} keyboardType="number-pad" />
      <Chips>{METHODS.map((m) => <Chip key={m} label={m} on={m === method} onPress={() => setMethod(m)} />)}</Chips>
      <Button label={t('takePayment')} icon="check"
        onPress={async () => (await act({ type: 'pay', orderId: order.id, amount: value, method }, `${rupees(value)} ✓`)) && onDone?.()} />
    </>
  );
}
