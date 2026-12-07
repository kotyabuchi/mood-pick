'use client';

import { useCallback, useState } from 'react';
import { useAnimate, useReducedMotion } from 'motion/react';

/**
 * ミシン目の向き
 * - vertical: 縦のミシン目 (半券が右にある横長チケット)
 * - horizontal: 横のミシン目 (半券が下にある縦長チケット)
 */
type PerforationDirection = 'vertical' | 'horizontal';

const EASE_TICKET = [0.3, 0.7, 0.2, 1] as const;

/** ギザギザの破れ目 (clip-path) */
const TORN_EDGES: Record<PerforationDirection, { main: string; stub: string }> =
  {
    vertical: {
      main: 'polygon(0 0, 100% 0, calc(100% - 6px) 12.5%, 100% 25%, calc(100% - 6px) 37.5%, 100% 50%, calc(100% - 6px) 62.5%, 100% 75%, calc(100% - 6px) 87.5%, 100% 100%, 0 100%)',
      stub: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 6px 87.5%, 0 75%, 6px 62.5%, 0 50%, 6px 37.5%, 0 25%, 6px 12.5%)',
    },
    horizontal: {
      main: 'polygon(0 0, 100% 0, 100% 100%, 93.75% calc(100% - 6px), 87.5% 100%, 81.25% calc(100% - 6px), 75% 100%, 68.75% calc(100% - 6px), 62.5% 100%, 56.25% calc(100% - 6px), 50% 100%, 43.75% calc(100% - 6px), 37.5% 100%, 31.25% calc(100% - 6px), 25% 100%, 18.75% calc(100% - 6px), 12.5% 100%, 6.25% calc(100% - 6px), 0 100%)',
      stub: 'polygon(0 0, 6.25% 6px, 12.5% 0, 18.75% 6px, 25% 0, 31.25% 6px, 37.5% 0, 43.75% 6px, 50% 0, 56.25% 6px, 62.5% 0, 68.75% 6px, 75% 0, 81.25% 6px, 87.5% 0, 93.75% 6px, 100% 0, 100% 100%, 0 100%)',
    },
  };

const MAIN = '[data-tear="main"]';

/** motion のアニメーション (thenable) を Promise にする */
function settle(animation: { then: (onResolve: () => void) => unknown }) {
  return new Promise<void>((resolve) => {
    animation.then(resolve);
  });
}
const STUB = '[data-tear="stub"]';
const STAMP = '[data-tear="stamp"]';

/**
 * チケットの半券を切り取るアニメーション。
 *
 * scope を付けた要素の中の
 * - `data-tear="main"`: チケット本体 (破れて少し揺れる)
 * - `data-tear="stub"`: 半券 (ちぎれて落ちる)
 * - `data-tear="stamp"`: ADMITTED のスタンプ (任意。押される)
 * を動かす。`prefers-reduced-motion` のときは動かさずに即座に終わる。
 */
export function useTicketTear<T extends HTMLElement = HTMLDivElement>(
  direction: PerforationDirection,
) {
  const [scope, animate] = useAnimate<T>();
  const reduceMotion = useReducedMotion();
  const [isTorn, setIsTorn] = useState(false);

  const has = useCallback(
    (selector: string) => !!scope.current?.querySelector(selector),
    [scope],
  );

  const tear = useCallback(async () => {
    setIsTorn(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(12);
    }
    if (reduceMotion || !scope.current) {
      if (has(STUB)) await animate(STUB, { opacity: 0 }, { duration: 0 });
      if (has(STAMP))
        await animate(STAMP, { opacity: 1, scale: 1 }, { duration: 0 });
      return;
    }

    const edges = TORN_EDGES[direction];
    const jobs: Promise<void>[] = [];

    if (has(MAIN)) {
      animate(MAIN, { clipPath: edges.main }, { duration: 0 });
      jobs.push(
        settle(
          animate(
            MAIN,
            direction === 'vertical'
              ? { x: [0, -4, 3, -1, 0] }
              : { y: [0, -3, 2, 0] },
            { duration: 0.42, ease: 'easeOut' },
          ),
        ),
      );
    }
    if (has(STUB)) {
      animate(STUB, { clipPath: edges.stub }, { duration: 0 });
      jobs.push(
        settle(
          animate(
            STUB,
            direction === 'vertical'
              ? {
                  x: [0, 3, 90],
                  y: [0, -3, 180],
                  rotate: [0, -4, 32],
                  opacity: [1, 1, 0],
                }
              : {
                  x: [0, -2, -30],
                  y: [0, 3, 280],
                  rotate: [0, 1.5, -14],
                  opacity: [1, 1, 0],
                },
            {
              duration: direction === 'vertical' ? 0.7 : 0.76,
              delay: 0.1,
              ease: EASE_TICKET,
              times: [0, 0.22, 1],
            },
          ),
        ),
      );
    }
    if (has(STAMP)) {
      jobs.push(
        settle(
          animate(
            STAMP,
            { opacity: [0, 1, 1], scale: [1.8, 0.94, 1] },
            { duration: 0.42, delay: 0.38, ease: EASE_TICKET },
          ),
        ),
      );
    }
    await Promise.all(jobs);
  }, [animate, direction, has, reduceMotion, scope]);

  /** 切る前の状態に戻す */
  const reset = useCallback(() => {
    setIsTorn(false);
    if (!scope.current) return;
    if (has(MAIN))
      animate(MAIN, { clipPath: 'none', x: 0, y: 0 }, { duration: 0 });
    if (has(STUB))
      animate(
        STUB,
        { clipPath: 'none', x: 0, y: 0, rotate: 0, opacity: 1 },
        { duration: 0 },
      );
    if (has(STAMP)) animate(STAMP, { opacity: 0 }, { duration: 0 });
  }, [animate, has, scope]);

  return { scope, tear, reset, isTorn };
}

export type { PerforationDirection };
