'use client';

import { PlayIcon } from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';

import { AdmittedStamp } from './admitted-stamp';
import { useTicketTear } from './use-ticket-tear';

import { MoodStamp } from '@/components/ui/mood-stamp';
import { formatRuntime, ticketSerial } from '@/lib/ticket';
import { getStreamingServiceInfo } from '@/lib/utils';

import type { WatchlistItem } from '@/types';

interface AdmitTicketProps {
  item: WatchlistItem;
  /** 半券を切り終わったら呼ぶ。reset でチケットを元に戻せる */
  onAdmit: (helpers: { reset: () => void }) => void;
}

/**
 * 「今夜の一本」の入場券。下の半券に「今すぐ見る」があり、
 * 押すと半券がミシン目から破れて落ち、本体に ADMITTED のスタンプが押される。
 */
export function AdmitTicket({ item, onAdmit }: AdmitTicketProps) {
  const { scope, tear, reset, isTorn } =
    useTicketTear<HTMLDivElement>('horizontal');

  const handleWatch = async () => {
    if (isTorn) return;
    await tear();
    onAdmit({ reset });
  };

  const detailHref = `/detail/${item.tmdbId}?type=${item.type === 'anime' ? 'tv' : item.type}`;
  const service = item.streaming[0]
    ? getStreamingServiceInfo(item.streaming[0].service).name
    : null;

  return (
    <m.div
      ref={scope}
      initial={{ opacity: 0, y: 24, rotate: -1.2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className="theme-paper relative text-ink"
    >
      <div
        data-tear="main"
        className="relative flex flex-col gap-3 rounded-t-md bg-paper px-4 pt-3.5 pb-[18px]"
      >
        <AdmittedStamp
          controlled
          className="absolute right-4 bottom-5 z-[1] text-[15px]"
        />
        <div className="flex justify-between font-mono text-[11px] tracking-[0.1em] text-ink-muted">
          <span>MOODPICK CINEMA</span>
          <span>{ticketSerial(item.tmdbId)}</span>
        </div>
        <Link href={detailHref} className="flex gap-3.5">
          <div className="relative w-24 h-36 shrink-0 overflow-hidden rounded-[2px] bg-ink/20">
            <Image
              src={item.posterUrl}
              alt={item.title}
              fill
              className="object-cover"
              sizes="96px"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <h2 className="font-serif font-extrabold text-[21px] leading-[1.35] line-clamp-3">
              {item.title}
            </h2>
            <dl className="grid grid-cols-[auto_auto] justify-start gap-x-3 gap-y-0.5 font-mono text-xs">
              {item.year > 0 && (
                <>
                  <dt className="text-ink-muted">YEAR</dt>
                  <dd>{item.year}</dd>
                </>
              )}
              {item.runtime > 0 && (
                <>
                  <dt className="text-ink-muted">TIME</dt>
                  <dd>{formatRuntime(item.runtime)}</dd>
                </>
              )}
              {service && (
                <>
                  <dt className="text-ink-muted">ON</dt>
                  <dd>{service}</dd>
                </>
              )}
            </dl>
            {item.moodTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.moodTags.map((moodId) => (
                  <MoodStamp key={moodId} moodId={moodId} size="md" />
                ))}
              </div>
            )}
          </div>
        </Link>
      </div>

      <div
        data-tear="stub"
        className="flex items-center gap-3.5 rounded-b-md border-t-2 border-dashed border-perforation bg-paper px-4 py-3.5 origin-[20%_0]"
      >
        <span className="font-mono font-semibold text-[13px] leading-tight tracking-[0.2em] text-accent">
          ADMIT
          <br />
          ONE
        </span>
        <m.button
          type="button"
          onClick={handleWatch}
          whileTap={{ scale: 0.97 }}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-sm bg-accent text-[15px] font-bold tracking-wider text-on-accent hover:bg-accent-hover transition-colors"
        >
          <PlayIcon size={14} weight="fill" aria-hidden="true" />
          今すぐ見る
        </m.button>
      </div>

      <span
        aria-hidden="true"
        className="ticket-notch -left-[11px] bottom-[67px] h-[22px] w-[22px]"
      />
      <span
        aria-hidden="true"
        className="ticket-notch -right-[11px] bottom-[67px] h-[22px] w-[22px]"
      />
    </m.div>
  );
}
