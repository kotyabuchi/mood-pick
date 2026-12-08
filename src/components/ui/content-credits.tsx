import Image from 'next/image';

import type {
  CastCredit,
  ContentCredits as ContentCreditsData,
  StaffCredit,
} from '@/types';

interface StaffCreditsProps {
  staff: StaffCredit[];
}

/** 主演・監督・脚本などを並べる生成りのチケット */
export function StaffCredits({ staff }: StaffCreditsProps) {
  if (staff.length === 0) return null;
  return (
    <section className="flex flex-col gap-2" data-testid="staff-credits">
      <h2 className="text-[13px] text-text-secondary">
        <span className="font-mono text-gold">CREDITS </span>
        主演・スタッフ
      </h2>
      <div className="theme-paper relative max-w-[720px] rounded-md bg-paper px-[18px] pt-3.5 pb-1.5 text-ink shadow-[0_10px_24px_rgba(0,0,0,0.35)] lg:px-6">
        <p className="flex justify-between pb-2 font-mono text-[10px] font-semibold tracking-[0.25em] text-accent">
          <span>STAFF &amp; CAST</span>
          <span aria-hidden="true">★</span>
        </p>
        <dl className="lg:grid lg:grid-cols-2 lg:gap-x-8">
          {staff.map((s) => (
            <div
              key={s.role}
              className={
                s.role === '主演'
                  ? 'grid grid-cols-[44px_minmax(0,1fr)] items-baseline gap-2.5 border-t border-dashed border-paper-line py-2.5 lg:col-span-2'
                  : 'grid grid-cols-[44px_minmax(0,1fr)] items-baseline gap-2.5 border-t border-dashed border-paper-line py-2.5'
              }
            >
              <dt className="text-xs text-ink-muted">{s.role}</dt>
              <dd className="text-sm font-bold leading-normal">
                {s.names.join('、')}
              </dd>
            </div>
          ))}
        </dl>
        {/* チケットの切り欠き */}
        <span
          aria-hidden="true"
          className="absolute top-[34px] -left-[7px] h-3.5 w-3.5 rounded-full bg-background"
        />
        <span
          aria-hidden="true"
          className="absolute top-[34px] -right-[7px] h-3.5 w-3.5 rounded-full bg-background"
        />
      </div>
    </section>
  );
}

interface CastCreditsProps {
  cast: CastCredit[];
}

/** 出演者 (スマホは横スクロール、PC は 6 列) */
export function CastCredits({ cast }: CastCreditsProps) {
  if (cast.length === 0) return null;
  return (
    <section className="flex flex-col gap-2" data-testid="cast-credits">
      <h2 className="text-[13px] text-text-secondary">
        <span className="font-mono text-gold">CAST </span>
        出演
      </h2>
      <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:grid lg:max-w-[720px] lg:grid-cols-6 lg:gap-x-4 lg:gap-y-5 lg:overflow-visible lg:px-0">
        {cast.map((c) => (
          <li
            key={c.id}
            className="flex w-[84px] shrink-0 flex-col gap-1.5 lg:w-auto lg:min-w-0"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] border-2 border-paper bg-surface-light">
              {c.photoUrl ? (
                <Image
                  src={c.photoUrl}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 120px, 84px"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-full items-center justify-center font-serif text-[28px] font-extrabold text-paper/55"
                >
                  {c.name.slice(0, 1)}
                </span>
              )}
            </div>
            <span className="text-xs font-bold leading-snug text-text-primary lg:text-[13px]">
              {c.name}
            </span>
            {c.character && (
              <span className="-mt-1 text-[11px] leading-snug text-text-secondary">
                {c.character}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface ContentCreditsProps {
  credits: ContentCreditsData;
}

/** 作品詳細の「主演・スタッフ」と「出演」 */
export function ContentCredits({ credits }: ContentCreditsProps) {
  return (
    <>
      <StaffCredits staff={credits.staff} />
      <CastCredits cast={credits.cast} />
    </>
  );
}
