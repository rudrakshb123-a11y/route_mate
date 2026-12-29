export function formatDepartureDateTime(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return 'Time TBA';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return 'Not recorded';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatFare(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Free';
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function toDateTimeLocalValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getDefaultDepartureValue(): string {
  const next = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const roundedMinutes = Math.ceil(next.getMinutes() / 15) * 15;
  next.setMinutes(roundedMinutes, 0, 0);
  return toDateTimeLocalValue(next);
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getUserRoleLabel(role: string): string {
  switch (role) {
    case 'driver':
      return 'Driver';
    case 'both':
      return 'Rider & Driver';
    default:
      return 'Rider';
  }
}
