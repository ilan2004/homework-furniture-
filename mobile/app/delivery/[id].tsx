import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Platform, View } from 'react-native';
import { balance, mustCollect } from '../../src/domain/rules.ts';
import { clock, rupees } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { Button, Card, Empty, Field, s, Screen, T, Tag } from '../../src/ui/base.tsx';
import { p, Signature, SignatureView, SpecList } from '../../src/ui/parts.tsx';
import { PayForm } from '../../src/ui/PayForm.tsx';
import { PieceArt } from '../../src/ui/PieceArt.tsx';

export default function Delivery() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, t, act, tell } = useSession();
  const router = useRouter();
  const order = orders.find((o) => o.id === id);
  const [photo, setPhoto] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [signature, setSignature] = useState<string[]>([]);
  const [drawing, setDrawing] = useState(false);

  if (!order) return <Screen back><Empty icon="search" title="Delivery not found" hint="It may have moved to another crew." /></Screen>;

  const open = (url: string) => Linking.openURL(url).catch(() => tell('This phone could not open that.', true));
  const place = encodeURIComponent(`${order.address}, ${order.city}`);

  async function takePhoto() {
    try {
      if (Platform.OS !== 'web') {
        const allowed = await ImagePicker.requestCameraPermissionsAsync();
        if (!allowed.granted) return tell('Allow the camera in phone settings to take the photo.', true);
      }
      const shot = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 });
      if (!shot.canceled) setPhoto(shot.assets[0].uri);
    } catch {
      tell('The camera did not open.', true);
    }
  }

  const header = (
    <Card>
      <T v="body">{order.address}, {order.city}</T>
      {!order.delivered && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind="soft" icon="phone" label={t('call')} style={{ flex: 1 }} onPress={() => open(`tel:${order.phone.replace(/\s/g, '')}`)} />
          <Button kind="soft" icon="map-pin" label={t('map')} style={{ flex: 1 }} onPress={() => open(`https://www.google.com/maps/search/?api=1&query=${place}`)} />
        </View>
      )}
    </Card>
  );
  const pieces = order.lines.map((l) => (
    <Card key={l.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <PieceArt kind={l.kind} spec={l.spec} width={96} />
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
        <Image source={{ uri: d.photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14 }} accessibilityLabel={t('photo')} />
        <View style={p.sign}><SignatureView paths={d.signature} /></View>
      </Screen>
    );
  }

  const collect = mustCollect(order);
  return (
    <Screen back title={order.customer} sub={order.id} scroll={!drawing}
      footer={
        <Button big kind="good" icon="check" label={t('handOver')}
          onPress={() => act({ type: 'deliver', orderId: order.id, receivedBy, photo, signature }, `${order.customer} ✓`) && router.replace('/')} />
      }>
      {header}
      {pieces}
      <Card>
        <T v="head">{collect ? `${t('collect')} ${rupees(balance(order))}` : order.onAccount ? t('onAccount') : t('paid')}</T>
        {collect && <PayForm key={balance(order)} order={order} />}
      </Card>
      <Card>
        <T v="head">{t('photo')}</T>
        {!!photo && <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 10 }} accessibilityLabel={t('photo')} />}
        <Button kind={photo ? 'soft' : 'main'} icon="camera" label={photo ? t('retake') : t('takePhoto')} onPress={takePhoto} />
      </Card>
      <Card>
        <Field label={t('receivedBy')} value={receivedBy} onChangeText={setReceivedBy} autoCapitalize="words" />
        <View style={s.row}>
          <T v="strong">{t('sign')}</T>
          {signature.length > 0 && <Button kind="soft" label={t('clear')} onPress={() => setSignature([])} />}
        </View>
        <Signature value={signature} onChange={setSignature} onDrawing={setDrawing} />
      </Card>
    </Screen>
  );
}
