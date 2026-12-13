export interface AvatarStyle {
  background: string;
  color: string;
}

const AVATAR_PALETTES: AvatarStyle[] = [
  { background: '#dbeafe', color: '#1d4ed8' },
  { background: '#dcfce7', color: '#15803d' },
  { background: '#f3e8ff', color: '#7e22ce' },
  { background: '#ffedd5', color: '#c2410c' },
  { background: '#e0f2fe', color: '#0369a1' },
  { background: '#fce7f3', color: '#be185d' },
  { background: '#fef3c7', color: '#b45309' },
  { background: '#e0e7ff', color: '#4338ca' }
];

export function getInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getAvatarStyle(name?: string | null): AvatarStyle {
  const text = (name ?? '').trim();
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export function formatSalary(salary?: number | null): string {
  if (salary === null || salary === undefined || Number.isNaN(Number(salary))) return '—';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2
  }).format(Number(salary));
}

export function normalizeDateInput(value?: string | null): string {
  if (!value) return '';
  return value.length >= 10 ? value.slice(0, 10) : value;
}
