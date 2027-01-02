import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Image, Linking, Platform, View } from 'react-native';
import { balance, mustCollect } from '../../src/domain/rules.ts';
import { clock, rupees, where } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { C } from '../../src/theme.ts';
import { Button, Card, Empty, Field, Screen, T, Tag } from '../../src/ui/base.tsx';
import { p, Signature, SignatureView, SpecList } from '../../src/ui/parts.tsx';
import { PayForm } from '../../src/ui/PayForm.tsx';
import { Plinth } from '../../src/ui/PieceArt.tsx';

export default function Delivery() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, t, act, tell, live, photoOf } = useSession();
  const router = useRouter();
  const order = orders.find((o) => o.id === id);
  const [photo, setPhoto] = useState({ uri: '', data: '' });
  const [receivedBy, setReceivedBy] = useState('');
  const [signature, setSignature] = useState<string[]>([]);
  const [drawing, setDrawing] = useState(false);

  if (!order) return <Screen back><Empty icon="search" title="Delivery not found" hint="It may have moved to another crew." /></Screen>;

  const open = (url: string) => Linking.openURL(url).catch(() => tell('This phone could not open that.', true));
  const place = encodeURIComponent(where(order));

  async function takePhoto() {
    try {
      if (Platform.OS !== 'web') {
        const allowed = await ImagePicker.requestCameraPermissionsAsync();
        if (!allowed.granted) return tell('Allow the camera in phone settings to take the photo.', true);
      }
      const shot = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (shot.canceled) return;
      // Small enough to send over a weak signal, still clear enough to prove the condition.
      const small = await (await ImageManipulator.manipulate(shot.assets[0].uri).resize({ width: 1400 }).renderAsync())
        .saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: live });
      setPhoto({ uri: small.uri, data: live ? small.base64 ?? '' : small.uri });
    } catch {
      tell('The camera did not open.', true);
    }
  }

  const header = (
    <Card>
      <T v="body">{where(order)}</T>
      {!order.delivered && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!!order.phone && <Button kind="soft" icon="phone" label={t('call')} style={{ flex: 1 }} onPress={() => open(`tel:${order.phone.replace(/\s/g, '')}`)} />}
          <Button kind="soft" icon="map-pin" label={t('map')} style={{ flex: 1 }} onPress={() => open(`https://www.google.com/maps/search/?api=1&query=${place}`)} />
        </View>
      )}
    </Card>
  );
  const pieces = order.lines.map((l) => (
    <Card key={l.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Plinth kind={l.kind} spec={l.spec} size={84} />
        <T v="head" style={{ flex: 1 }}>{l.qty > 1 ? `${l.qty} × ` : ''}{l.item}</T>
      </View>
      <SpecList kind={l.kind} spec={l.spec} />
    </Card>
  ));

  if (order.delivered) {
    const d = order.delivered;
    return (
      <Screen back title={order.customer} sub={order.id}>
        <Tag tone="good" icon="check" label={`${t('receivedBy')}: ${d.receivedBy}, ${clock(d.at)}`} />
        {header}
        {pieces}
        <Image source={photoOf(d.photo)} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14 }} accessibilityLabel={t('photo')} />
        <View style={p.sign}><SignatureView paths={d.signature} /></View>
      </Screen>
    );
  }

  const collect = mustCollect(order);
  return (
    <Screen back title={order.customer} sub={order.id} scroll={!drawing}
      footer={
        <Button big kind="good" icon="check" label={t('handOver')}
          onPress={async () => (await act({ type: 'deliver', orderId: order.id, receivedBy, photo: photo.data, signature }, `${order.customer} ✓`)) && router.replace('/')} />
      }>
      {header}
      {pieces}
      <Card>
        <Step n={1} done={!collect} title={collect ? `${t('collect')} ${rupees(balance(order))}` : order.onAccount ? t('onAccount') : t('paid')} />
        {collect && <PayForm key={balance(order)} order={order} />}
      </Card>
      <Card>
        <Step n={2} done={!!photo.uri} title={t('photo')} />
        {!!photo.uri && <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 10 }} accessibilityLabel={t('photo')} />}
        <Button kind={photo.uri ? 'soft' : 'main'} icon="camera" label={photo.uri ? t('retake') : t('takePhoto')} onPress={takePhoto} />
      </Card>
      <Card>
        <Step n={3} done={!!receivedBy.trim() && signature.length > 0} title={t('sign')} />
        <Field label={t('receivedBy')} value={receivedBy} onChangeText={setReceivedBy} autoCapitalize="words" />
        <Signature value={signature} onChange={setSignature} onDrawing={setDrawing} />
        {signature.length > 0 && <Button kind="plain" icon="rotate-ccw" label={t('clear')} onPress={() => setSignature([])} />}
      </Card>
    </Screen>
  );
}

/** Numbered heading that turns into a tick, so the crew sees what is left. */
function Step({ n, done, title }: { n: number; done: boolean; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessible accessibilityLabel={`${title}${done ? ', done' : ''}`}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: done ? C.good : C.bronzeSoft, alignItems: 'center', justifyContent: 'center' }}>
        {done ? <Feather name="check" size={18} color="#fff" /> : <T v="strong" style={{ color: C.bronze }}>{n}</T>}
      </View>
      <T v="head" style={{ flex: 1 }}>{title}</T>
    </View>
  );
}
