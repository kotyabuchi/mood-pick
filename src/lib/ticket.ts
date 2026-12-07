/** 上映時間を活字風に (118 → "1h 58m", 45 → "45m") */
export function formatRuntime(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/** チケットの通し番号 (作品IDの下4桁) */
export function ticketSerial(id: number | string): string {
  const digits = String(id).replace(/\D/g, '');
  return `No.${digits.slice(-4).padStart(4, '0')}`;
}

/** 2桁ゼロ埋めの件数 (3 → "03") */
export function formatCount(count: number): string {
  return String(count).padStart(2, '0');
}
