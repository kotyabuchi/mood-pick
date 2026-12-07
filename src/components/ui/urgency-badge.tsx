import { daysUntil, formatExpirationText } from '@/lib/utils';

interface UrgencyBadgeProps {
  expiresAt: string;
}

export function UrgencyBadge({ expiresAt }: UrgencyBadgeProps) {
  const days = daysUntil(expiresAt);

  if (days > 7 || days < 0) return null;

  return (
    <span className="inline-flex rounded-[2px] bg-accent px-1.5 py-0.5 font-mono text-[11px] text-on-accent">
      {formatExpirationText(expiresAt)}
    </span>
  );
}
