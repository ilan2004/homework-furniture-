import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, useWindowDimensions, View } from 'react-native';
import { SIZES } from '../../src/domain/catalog.ts';
import { GST, isPadded } from '../../src/domain/rules.ts';
import type { Catalog, Product } from '../../src/domain/types.ts';
import { rupees } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { C } from '../../src/theme.ts';
import { Button, Card, Chip, Chips, Empty, Field, Press, s, Screen, Slide, T } from '../../src/ui/base.tsx';
import { PickProduct, PickSwatch, Stepper } from '../../src/ui/Pick.tsx';
import { Plinth } from '../../src/ui/PieceArt.tsx';
import { emptyPlace, isStarted, PlaceFields } from '../../src/ui/PlaceFields.tsx';

type Draft = { product: Product; fabric: string; polish: string; size: string; qty: number; note: string };

export default function NewQuote() {
  const { catalog } = useSession();
  if (!catalog.products.length) {
    return <Screen back><Empty icon="tag" title="No products with a price" hint="Ask the office to add selling prices in ERPNext." /></Screen>;
  }
  return <Form catalog={catalog} />;
}

/** Two short pages: the pieces, then the customer. */
function Form({ catalog }: { catalog: Catalog }) {
  const { user, act } = useSession();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    const product = catalog.products.find((p) => p.kind === 'sofa') ?? catalog.products[0];
    return [{ product, fabric: Object.keys(catalog.fabrics)[0] ?? '', polish: Object.keys(catalog.polishes)[0] ?? '', size: SIZES[product.kind][0], qty: 1, note: '' }];
  });
  const [at, setAt] = useState(0);
  const [who, setWho] = useState(false);
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [showroom, setShowroom] = useState(user.showroom ?? catalog.showrooms[0] ?? '');
  const [withPlace, setWithPlace] = useState(false);
  const [place, setPlace] = useState(() => emptyPlace(showroom));

  // Android's own back button goes from the customer to the pieces, not out of the quotation.
  useEffect(() => {
    if (!who) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setWho(false);
      return true;
    });
    return () => sub.remove();
  }, [who]);

  const now = drafts[at];
  const padded = isPadded(now.product.kind);
  const total = Math.round(drafts.reduce((n, d) => n + d.product.price * d.qty, 0) * (1 + GST));
  const change = (next: Partial<Draft>) => setDrafts(drafts.map((d, i) => (i === at ? { ...d, ...next } : d)));
  const look = (d: Draft) => ({ polish: d.polish, fabric: isPadded(d.product.kind) ? d.fabric : undefined });

  function add() {
    // A set usually shares its wood and fabric, so the next piece starts from this one.
    setDrafts([...drafts, { ...now, qty: 1, note: '' }]);
    setAt(drafts.length);
  }
  function remove() {
    setDrafts(drafts.filter((_, i) => i !== at));
    setAt(Math.max(0, at - 1));
  }

  async function save() {
    const ok = await act({
      type: 'quote',
      quote: {
        customer: customer.trim(), phone: phone.trim(), showroom,
        lines: drafts.map((d) => ({
          code: d.product.code, qty: d.qty,
          spec: { wood: 'Solid ash wood', polish: d.polish, size: d.size, ...(isPadded(d.product.kind) && { fabric: d.fabric }), ...(d.note.trim() && { note: d.note.trim() }) },
        })),
        ...(withPlace && isStarted(place) && { address: place }),
      },
    }, 'Quotation saved');
    if (ok) router.back();
  }

  const footer = (
    <View style={s.row}>
      <View>
        <T v="head" style={{ fontSize: 22 }}>{rupees(total)}</T>
        <T v="small">with 18% GST</T>
      </View>
      {who
        ? <Button label="Save quotation" icon="check" onPress={save} />
        : <Button label="Next: customer" onPress={() => setWho(true)} />}
    </View>
  );

  if (who) {
    return (
      <Screen key="who" back onBack={() => setWho(false)} title="Who is it for?" footer={footer}>
        <Card>
          <Field label="Customer name" value={customer} onChangeText={setCustomer} autoCapitalize="words" autoFocus />
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          {!user.showroom && (
            <>
              <T v="strong">Showroom</T>
              <Chips>{catalog.showrooms.map((r) => <Chip key={r} label={r} on={r === showroom} onPress={() => setShowroom(r)} />)}</Chips>
            </>
          )}
          {withPlace
            ? <PlaceFields value={place} onChange={setPlace} />
            : <Button kind="soft" icon="map-pin" label="Add delivery address" onPress={() => setWithPlace(true)} />}
          {!withPlace && <T v="small">The address can wait until the customer says yes.</T>}
        </Card>
        <Card>
          {drafts.map((d, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Plinth kind={d.product.kind} spec={look(d)} size={60} />
              <View style={{ flex: 1 }}>
                <T v="strong">{d.qty > 1 ? `${d.qty} × ` : ''}{d.product.name}</T>
                <T v="small" lines={1}>{[look(d).fabric, d.polish].filter(Boolean).join(', ')}</T>
              </View>
              <T v="small">{rupees(d.product.price * d.qty)}</T>
            </View>
          ))}
          <T v="small">Prices here are before GST.</T>
        </Card>
      </Screen>
    );
  }

  // The piece stays in sight while its fabric and polish change.
  const preview = (
    <View style={{ gap: 10 }}>
      <Plinth kind={now.product.kind} spec={look(now)} tall={Math.round(Math.min(170, height * 0.2))} />
      <View style={s.row}>
        <View style={{ flexShrink: 1 }}>
          <T v="title" style={{ fontSize: 25, lineHeight: 31 }}>{now.product.name}</T>
          <T v="small">{[look(now).fabric, now.polish, now.size].filter(Boolean).join(', ')}</T>
        </View>
        <Stepper value={now.qty} onChange={(qty) => change({ qty })} />
      </View>
    </View>
  );

  return (
    <Screen key="what" back title="New quotation" footer={footer} pinned={preview}>
      <Slide>
        {drafts.map((d, i) => (
          <Press key={i} accessibilityLabel={`Piece ${i + 1}, ${d.product.name}`} accessibilityState={{ selected: i === at }} onPress={() => setAt(i)}
            style={{ borderRadius: 19, borderWidth: 2, borderColor: i === at ? C.ink : 'transparent', padding: 2 }}>
            <Plinth kind={d.product.kind} spec={look(d)} size={62} />
          </Press>
        ))}
        <Press accessibilityLabel="Add another piece" onPress={add}
          style={{ height: 70, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#8E9290', paddingHorizontal: 16, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="plus" size={20} color={C.ink} />
          <T v="strong">Add piece</T>
        </Press>
      </Slide>

      <Choice title="Piece">
        <PickProduct products={catalog.products} code={now.product.code} look={{ polish: now.polish, fabric: now.fabric }}
          onPick={(product) => change({ product, ...(product.kind !== now.product.kind && { size: SIZES[product.kind][0] }) })} />
      </Choice>
      {padded && <Choice title="Fabric"><PickSwatch range={catalog.fabrics} value={now.fabric} onPick={(fabric) => change({ fabric })} /></Choice>}
      <Choice title="Polish"><PickSwatch range={catalog.polishes} value={now.polish} onPick={(polish) => change({ polish })} /></Choice>
      <Choice title="Size">
        <Chips>{SIZES[now.product.kind].map((x) => <Chip key={x} label={x} on={x === now.size} onPress={() => change({ size: x })} />)}</Chips>
        <T v="small">List price is the same for every size. Ask the office if this size costs more.</T>
      </Choice>
      <Field label="Special instructions" value={now.note} onChangeText={(note) => change({ note })} placeholder="Narrow lift, custom height, one fabric lot" multiline />
      {drafts.length > 1 && <Button kind="late" icon="trash-2" label={`Remove ${now.product.name}`} onPress={remove} />}
    </Screen>
  );
}

const Choice = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ gap: 10, marginTop: 8 }}>
    <T v="strong">{title}</T>
    {children}
  </View>
);
