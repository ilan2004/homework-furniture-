import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Quote } from '../domain/types.ts';
import { rupees, shortDate } from '../format.ts';
import { Card, s, T, Tag } from '../ui/base.tsx';
import { PieceArt } from '../ui/PieceArt.tsx';

export function QuoteCard({ quote }: { quote: Quote }) {
  const router = useRouter();
  return (
    <Card onPress={() => router.push(`/quote/${quote.id}`)} label={`Quotation for ${quote.customer}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <PieceArt kind={quote.kind} spec={quote.spec} width={72} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={s.row}>
          <T v="head" lines={1} style={{ flexShrink: 1 }}>{quote.customer}</T>
          {quote.orderId ? <Tag label="Ordered" tone="good" /> : <T v="small">{shortDate(quote.date)}</T>}
        </View>
        <T v="small">{quote.qty > 1 ? `${quote.qty} × ` : ''}{quote.item}{quote.more ? ` and ${quote.more} more` : ''}</T>
        <T v="strong">{rupees(quote.total)}</T>
      </View>
    </Card>
  );
}
