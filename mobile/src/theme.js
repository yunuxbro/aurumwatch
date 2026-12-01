/** Onyx & Gold palette shared with the web app. */
export const colors = {
  bg: '#090806',
  surface: '#17140F',
  surface2: '#1F1B14',
  border: 'rgba(228,185,91,0.16)',
  borderStrong: 'rgba(228,185,91,0.32)',
  gold: '#E4B95B',
  goldLight: '#F6DC98',
  goldDark: '#B8852A',
  text: '#F7EFDD',
  textSecondary: '#D8CCB2',
  muted: '#A99D85',
  up: '#4FD6A2',
  down: '#FF8278',
  warn: '#F5C458',
};

export const goldGradient = ['#F8E2A2', '#E6B955', '#B8852A'];

export const lkr = (value, digits = 0) =>
  Number.isFinite(value) ? `Rs ${Number(value).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits })}` : '—';

export const pct = (value, digits = 2) =>
  Number.isFinite(value) ? `${value >= 0 ? '+' : ''}${value.toFixed(digits)}%` : '—';
