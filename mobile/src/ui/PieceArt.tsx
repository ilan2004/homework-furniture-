import { Text, View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import { colourOf } from '../domain/catalog.ts';
import type { Kind, Spec } from '../domain/types.ts';
import { useApp } from '../store.tsx';
import { C, F, tint } from '../theme.ts';

const FALLBACK = '#B9BDBB';

/** The piece drawn in the fabric and polish the customer chose. */
export function PieceArt({ kind, spec, width = 84 }: { kind: Kind; spec: Pick<Spec, 'polish' | 'fabric'>; width?: number }) {
  const { catalog } = useApp();
  const wood = colourOf(catalog.polishes, spec.polish) ?? FALLBACK;
  const cloth = colourOf(catalog.fabrics, spec.fabric) ?? FALLBACK;
  const shade = 'rgba(0,0,0,0.16)';
  const light = 'rgba(255,255,255,0.14)';
  return (
    <Svg width={width} height={width * 0.7} viewBox="0 0 120 84" accessibilityLabel={`${kind}, ${spec.polish}${spec.fabric ? `, ${spec.fabric}` : ''}`}>
      <Ellipse cx={60} cy={77} rx={54} ry={4} fill="rgba(0,0,0,0.07)" />
      {kind === 'sofa' && (
        <G>
          <Path d="M18 66h6l-2 11h-3zM96 66h6l-1 11h-3z" fill={wood} />
          <Rect x={16} y={20} width={44} height={36} rx={8} fill={cloth} />
          <Rect x={60} y={20} width={44} height={36} rx={8} fill={cloth} />
          <Rect x={16} y={20} width={88} height={36} rx={8} fill={light} />
          <Path d="M60 22v30" stroke={shade} strokeWidth={1.6} />
          <Rect x={16} y={44} width={88} height={18} rx={5} fill={cloth} />
          <Path d="M60 45v16M18 45.5h84" stroke={shade} strokeWidth={1.6} />
          <Rect x={6} y={34} width={17} height={30} rx={7} fill={cloth} />
          <Rect x={97} y={34} width={17} height={30} rx={7} fill={cloth} />
          <Path d="M23 40v23M97 40v23" stroke={shade} strokeWidth={1.6} />
          <Rect x={12} y={62} width={96} height={6} rx={2} fill={wood} />
        </G>
      )}
      {kind === 'chair' && (
        <G>
          <Path d="M38 10l5 66M82 10l-5 66" stroke={wood} strokeWidth={5} strokeLinecap="round" />
          <Path d="M38 12q22-7 44 0l-1.5 21q-20.5-5-41 0z" fill={cloth} stroke={wood} strokeWidth={3} />
          <Path d="M36 54l-4 22M84 54l4 22" stroke={wood} strokeWidth={5} strokeLinecap="round" />
          <Path d="M38 43h44l5 10H33z" fill={cloth} />
          <Rect x={31} y={52} width={58} height={6} rx={3} fill={wood} />
        </G>
      )}
      {kind === 'bed' && (
        <G>
          <Rect x={10} y={10} width={100} height={46} rx={5} fill={wood} />
          <Path d="M35 12v30M60 12v30M85 12v30" stroke={shade} strokeWidth={1.6} />
          <Rect x={22} y={32} width={34} height={14} rx={6} fill="#FBFBFA" stroke={shade} />
          <Rect x={64} y={32} width={34} height={14} rx={6} fill="#FBFBFA" stroke={shade} />
          <Path d="M14 46q0-4 5-4h82q5 0 5 4v16H14z" fill="#E4E7E6" />
          <Rect x={8} y={58} width={104} height={11} rx={3} fill={wood} />
          <Path d="M12 69h6v8h-6zM102 69h6v8h-6z" fill={wood} />
        </G>
      )}
      {kind === 'table' && (
        <G>
          <Path d="M22 34l-6 43M98 34l6 43" stroke={wood} strokeWidth={6} strokeLinecap="round" />
          <Path d="M36 36l-3 30M84 36l3 30" stroke={wood} strokeWidth={4} strokeLinecap="round" opacity={0.65} />
          <Rect x={18} y={32} width={84} height={7} fill={wood} />
          <Rect x={18} y={32} width={84} height={7} fill={shade} />
          <Rect x={6} y={25} width={108} height={8} rx={3} fill={wood} />
        </G>
      )}
      {kind === 'small' && (
        <G>
          <Path d="M36 62l-3 15M84 62l3 15" stroke={wood} strokeWidth={5} strokeLinecap="round" />
          <Rect x={30} y={34} width={60} height={30} rx={3} fill={wood} />
          <Rect x={35} y={41} width={50} height={17} rx={2} fill={light} stroke={shade} />
          <Ellipse cx={60} cy={49.5} rx={3} ry={2} fill={shade} />
          <Rect x={25} y={29} width={70} height={7} rx={3} fill={wood} />
        </G>
      )}
    </Svg>
  );
}

/** The piece in front of a wall tinted from its own fabric, or its polish if it has none. */
export function Plinth({ kind, spec, size = 88, tall, extra = 0 }: {
  kind: Kind; spec: Pick<Spec, 'polish' | 'fabric'>; size?: number; /** Full-width stage of this height. */ tall?: number; /** More pieces not shown. */ extra?: number;
}) {
  const { catalog } = useApp();
  const wall = tint(colourOf(catalog.fabrics, spec.fabric) ?? colourOf(catalog.polishes, spec.polish) ?? FALLBACK);
  return (
    <View style={{ width: tall ? '100%' : size, height: tall ?? size, borderRadius: tall ? 20 : 16, backgroundColor: wall, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {tall && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '27%', backgroundColor: 'rgba(0,0,0,0.05)' }} />}
      <PieceArt kind={kind} spec={spec} width={tall ? tall * 1.12 : size * 0.84} />
      {extra > 0 && (
        <View style={{ position: 'absolute', right: 5, bottom: 5, minWidth: 24, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 12, color: '#fff' }}>+{extra}</Text>
        </View>
      )}
    </View>
  );
}
