import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Quote } from '../domain/types.ts';
import { pieces, rupees, shortDate } from '../format.ts';
import { Card, s, T, Tag } from '../ui/base.tsx';
import { Plinth } from '../ui/PieceArt.tsx';

export function QuoteCard({ quote }: { quote: Quote }) {
  const router = useRouter();
  const [first] = quote.lines;
  return (
    <Card onPress={() => router.push(`/quote/${quote.id}`)} label={`Quotation for ${quote.customer}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Plinth kind={first.kind} spec={first.spec} size={80} extra={quote.lines.length - 1} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={s.row}>
          <T v="head" lines={1} style={{ flexShrink: 1 }}>{quote.customer}</T>
          {quote.orderId ? <Tag label="Ordered" tone="good" /> : <T v="small">{shortDate(quote.date)}</T>}
        </View>
        <T v="small" lines={1}>{pieces(quote.lines)}</T>
        <T v="strong">{rupees(quote.total)}</T>
      </View>
    </Card>
  );
}
