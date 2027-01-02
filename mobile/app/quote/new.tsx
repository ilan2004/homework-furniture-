import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SIZES } from '../../src/domain/catalog.ts';
import { GST, isPadded } from '../../src/domain/rules.ts';
import type { Catalog, Product } from '../../src/domain/types.ts';
import { rupees } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { C } from '../../src/theme.ts';
import { Button, Card, Chip, Chips, Empty, Field, s, Screen, T } from '../../src/ui/base.tsx';
import { PieceArt } from '../../src/ui/PieceArt.tsx';
import { emptyPlace, isStarted, PlaceFields } from '../../src/ui/PlaceFields.tsx';

export default function NewQuote() {
  const { catalog } = useSession();
  if (!catalog.products.length) {
    return <Screen back><Empty icon="tag" title="No products with a price" hint="Ask the office to add selling prices in ERPNext." /></Screen>;
  }
  return <Form catalog={catalog} first={catalog.products.find((p) => p.kind === 'sofa') ?? catalog.products[0]} />;
}

function Form({ catalog, first }: { catalog: Catalog; first: Product }) {
  const { user, act } = useSession();
  const router = useRouter();
  const [item, setItem] = useState(first);
  const [fabric, setFabric] = useState(Object.keys(catalog.fabrics)[0] ?? '');
  const [polish, setPolish] = useState(Object.keys(catalog.polishes)[0] ?? '');
  const [size, setSize] = useState(SIZES[first.kind][0]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [showroom, setShowroom] = useState(user.showroom ?? catalog.showrooms[0] ?? '');
  const [place, setPlace] = useState(() => emptyPlace(showroom));

  const padded = isPadded(item.kind);
  const total = Math.round(item.price * qty * (1 + GST));

  async function save() {
    const ok = await act({
      type: 'quote',
      quote: {
        customer: customer.trim(), phone: phone.trim(), showroom, code: item.code, qty,
        ...(isStarted(place) && { address: place }),
        spec: { wood: 'Solid ash wood', polish, size, ...(padded && { fabric }), ...(note.trim() && { note: note.trim() }) },
      },
    }, 'Quotation saved');
    if (ok) router.back();
  }

  return (
    <Screen back title="New quotation"
      footer={
        <View style={s.row}>
          <View>
            <T v="head">{rupees(total)}</T>
            <T v="small">with 18% GST</T>
          </View>
          <Button label="Save quotation" onPress={save} />
        </View>
      }>
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
        <PieceArt kind={item.kind} spec={{ polish, fabric: padded ? fabric : undefined }} width={230} />
        <T v="head">{item.name}</T>
        <T v="small">{polish}{padded ? `, ${fabric}` : ''}</T>
      </Card>
      <Card>
        <T v="strong">Piece</T>
        <Chips>{catalog.products.map((x) => <Chip key={x.code} label={x.name} on={x.code === item.code} onPress={() => { setItem(x); if (x.kind !== item.kind) setSize(SIZES[x.kind][0]); }} />)}</Chips>
        {padded && (
          <>
            <T v="strong">Fabric</T>
            <Chips>{Object.entries(catalog.fabrics).map(([n, hex]) => <Chip key={n} label={n} swatch={hex} on={n === fabric} onPress={() => setFabric(n)} />)}</Chips>
          </>
        )}
        <T v="strong">Polish</T>
        <Chips>{Object.entries(catalog.polishes).map(([n, hex]) => <Chip key={n} label={n} swatch={hex} on={n === polish} onPress={() => setPolish(n)} />)}</Chips>
        <T v="strong">Size</T>
        <Chips>{SIZES[item.kind].map((x) => <Chip key={x} label={x} on={x === size} onPress={() => setSize(x)} />)}</Chips>
        <T v="small">List price is the same for every size here. Size pricing needs the real price list.</T>
        <View style={s.row}>
          <T v="strong">Quantity</T>
          <View style={[s.row, { gap: 4 }]}>
            <Button kind="soft" label="−" onPress={() => setQty(Math.max(1, qty - 1))} />
            <T v="head" style={{ minWidth: 44, textAlign: 'center' }}>{qty}</T>
            <Button kind="soft" label="+" onPress={() => setQty(qty + 1)} />
          </View>
        </View>
        <Field label="Special instructions" value={note} onChangeText={setNote} placeholder="Narrow lift, custom height, one fabric lot" multiline />
      </Card>
      <Card>
        {!user.showroom && (
          <>
            <T v="strong">Showroom</T>
            <Chips>{catalog.showrooms.map((r) => <Chip key={r} label={r} on={r === showroom} onPress={() => setShowroom(r)} />)}</Chips>
          </>
        )}
        <Field label="Customer name" value={customer} onChangeText={setCustomer} autoCapitalize="words" />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <T v="small" style={{ color: C.sub }}>The address can wait until the customer says yes.</T>
        <PlaceFields value={place} onChange={setPlace} />
      </Card>
    </Screen>
  );
}
