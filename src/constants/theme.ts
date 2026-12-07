import {
  BrainIcon,
  CoffeeIcon,
  HeartBreakIcon,
  LightningIcon,
  SmileyIcon,
} from '@phosphor-icons/react/ssr';

export const Colors = {
  background: '#1E1B18',
  surface: '#2A2622',
  surfaceLight: '#342F29',
  border: '#4A433A',

  textPrimary: '#EDE5D3',
  textSecondary: '#A79E8F',
  textDisabled: '#7D7366',

  accent: '#8E2F35',
  accentHover: '#A3393F',
  accentSubtle: 'rgba(142, 47, 53, 0.2)',
  onAccent: '#F4ECDA',

  gold: '#C9A76A',
  goldLight: '#E0C48E',

  paper: '#EFE6D2',
  paperLight: '#F7F1E3',
  perforation: '#B8AA8C',
  ink: '#2B2622',
  inkMuted: '#6B6157',

  success: '#6F8F5A',
  warning: '#C9A76A',
  error: '#D9695F',
  info: '#7D8FB3',
} as const;

/** 気分ごとのスタンプのインク色 */
export const MoodColors = {
  excited: '#A9483A',
  sad: '#4E5F80',
  funny: '#82630F',
  think: '#2F6A63',
  chill: '#566C43',
} as const;

export const Moods = [
  {
    id: 'excited',
    icon: LightningIcon,
    label: '興奮したい',
    shortLabel: '興奮',
  },
  {
    id: 'sad',
    icon: HeartBreakIcon,
    label: '切ない気分',
    shortLabel: '切ない',
  },
  { id: 'funny', icon: SmileyIcon, label: '笑いたい', shortLabel: '笑い' },
  { id: 'think', icon: BrainIcon, label: '考えたい', shortLabel: '思考' },
  {
    id: 'chill',
    icon: CoffeeIcon,
    label: 'まったりしたい',
    shortLabel: 'まったり',
  },
] as const;

export const Durations = [
  { id: '30min', label: '30分', minutes: 30 },
  { id: '1hour', label: '1時間', minutes: 60 },
  { id: '2hour', label: '2時間', minutes: 120 },
  {
    id: 'unlimited',
    label: '時間を気にしない',
    minutes: Number.POSITIVE_INFINITY,
  },
] as const;

export const AttentionLevels = [
  { id: 'focused', label: 'がっつり集中' },
  { id: 'casual', label: 'ながら見OK' },
] as const;
