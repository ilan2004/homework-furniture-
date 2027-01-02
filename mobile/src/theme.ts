import type { Status } from './domain/types.ts';

/** Ink and bronze come from the Homework logo. */
export const C = {
  bg: '#EDEFEE',
  card: '#FFFFFF',
  ink: '#231F20',
  sub: '#5B5D5C',
  line: '#DADEDC',
  bronze: '#6D4F1F',
  bronzeSoft: '#F0E9DB',
  late: '#A3341A',
  lateSoft: '#FAE7E1',
  risk: '#825400',
  riskSoft: '#FBEFD5',
  ready: '#215873',
  readySoft: '#E1EEF4',
  good: '#2C663B',
  goodSoft: '#E2F0E5',
};

export const F = {
  head: 'Cabin_700Bold',
  body: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  bold: 'InstrumentSans_600SemiBold',
};

export const TONE = {
  late: [C.late, C.lateSoft],
  risk: [C.risk, C.riskSoft],
  ready: [C.ready, C.readySoft],
  good: [C.good, C.goodSoft],
  plain: [C.sub, C.bg],
  bronze: [C.bronze, C.bronzeSoft],
} as const;
export type Tone = keyof typeof TONE;

export const STATUS_TONE: Record<Status, Tone> = {
  Late: 'late',
  'At Risk': 'risk',
  Ready: 'ready',
  'On Track': 'good',
  Delivered: 'plain',
};
