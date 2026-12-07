'use client';

import { useEffect, useRef, useState } from 'react';
import {
  HouseSimpleIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  RssIcon,
  ShuffleIcon,
  SlidersHorizontalIcon,
} from '@phosphor-icons/react/ssr';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';

import type { Icon } from '@phosphor-icons/react';

/** シナプレ管理くんのボトムナビと同じ寸法・曲線 */
const OFF_W = 54;
const ON_W = 102;
const GAP = 2;
const PAD = 5;
const EASE = [0.3, 0.7, 0.2, 1] as const;

const TABS: { href: string; label: string; icon: Icon }[] = [
  { href: '/', label: 'ホーム', icon: HouseSimpleIcon },
  { href: '/list', label: 'リスト', icon: ListBulletsIcon },
  { href: '/search', label: '探す', icon: MagnifyingGlassIcon },
  { href: '/feed', label: 'フィード', icon: RssIcon },
];

const QUICK_ACTIONS: { href: string; label: string; icon: Icon }[] = [
  { href: '/search?focus=title', label: '見たいに追加', icon: PlusIcon },
  { href: '/search', label: '気分で選ぶ', icon: SlidersHorizontalIcon },
  { href: '/results?pick=random', label: 'おまかせで1本', icon: ShuffleIcon },
];

const SURFACE =
  'bg-[rgba(42,38,34,0.78)] backdrop-blur-[18px] backdrop-saturate-[1.3] shadow-[inset_0_1px_0_rgba(239,230,210,0.08),0_12px_32px_rgba(0,0,0,0.45)]';

function activeIndex(pathname: string): number {
  const index = TABS.findIndex((tab) =>
    tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href),
  );
  // 結果・詳細は「探す」「ホーム」の流れの中にいるので近いタブを選ぶ
  if (index >= 0) return index;
  if (pathname.startsWith('/results')) return 2;
  return 0;
}

/** スクロール方向でナビを縮める */
function useCompactOnScroll() {
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    const delta = latest - previous;
    if (latest < 80) setCompact(false);
    else if (delta > 6) setCompact(true);
    else if (delta < -6) setCompact(false);
  });
  return [compact, setCompact] as const;
}

/**
 * 画面の下に浮かぶカプセル型のナビと、右のクイック操作ボタン。
 * 選んでいるタブには生成りの紙色のカプセルが滑って敷かれ、下へ読み進めると縮む。
 */
export function FloatingNav() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [compact, setCompact] = useCompactOnScroll();
  const [quickOpen, setQuickOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);

  const current = activeIndex(pathname);
  const currentTab = TABS[current];

  // 画面が変わったらクイック操作を閉じ、ナビを元の大きさに戻す
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname の変化だけを契機にする
  useEffect(() => {
    setQuickOpen(false);
    setCompact(false);
  }, [pathname]);

  useEffect(() => {
    if (!quickOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setQuickOpen(false);
        fabRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickOpen]);

  const spring = reduceMotion
    ? { duration: 0 }
    : { duration: 0.36, ease: EASE };
  const fabSize = compact ? 52 : 68;

  return (
    <>
      <AnimatePresence>
        {quickOpen && (
          <motion.button
            type="button"
            aria-label="クイック操作を閉じる"
            tabIndex={-1}
            onClick={() => setQuickOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 z-40 bg-[rgba(10,8,6,0.55)] cursor-default"
          />
        )}
      </AnimatePresence>

      <div className="lg:hidden fixed left-4 right-4 bottom-[calc(env(safe-area-inset-bottom)+20px)] z-50 flex items-end justify-between gap-2.5 pointer-events-none">
        <AnimatePresence mode="popLayout" initial={false}>
          {compact ? (
            <motion.nav
              key="mini"
              aria-label="メインメニュー"
              initial={{ opacity: 0, scale: 0.9, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 8 }}
              transition={spring}
              style={{ originX: 0, originY: 1 }}
              className={cn(
                'pointer-events-auto h-[52px] p-1 rounded-[26px] flex',
                SURFACE,
              )}
            >
              <button
                type="button"
                onClick={() => setCompact(false)}
                aria-label={`${currentTab.label}（メニューを広げる）`}
                className="h-11 pl-3 pr-4 rounded-[22px] bg-paper text-ink flex items-center gap-2"
              >
                <currentTab.icon size={22} weight="bold" aria-hidden="true" />
                <span className="text-[13px] font-bold">
                  {currentTab.label}
                </span>
              </button>
            </motion.nav>
          ) : (
            <motion.nav
              key="full"
              aria-label="メインメニュー"
              initial={{ opacity: 0, scale: 0.92, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 8 }}
              transition={spring}
              style={{ originX: 0, originY: 1 }}
              className={cn(
                'pointer-events-auto relative h-[68px] rounded-[34px] flex',
                SURFACE,
              )}
            >
              <div className="relative flex gap-[2px]" style={{ padding: PAD }}>
                <motion.span
                  aria-hidden="true"
                  className="absolute top-[5px] bottom-[5px] left-0 rounded-[29px] bg-paper shadow-[0_2px_8px_rgba(0,0,0,0.25)]"
                  style={{ width: ON_W }}
                  initial={false}
                  animate={{ x: PAD + current * (OFF_W + GAP) }}
                  transition={spring}
                />
                {TABS.map((tab, index) => {
                  const active = index === current;
                  const Icon = tab.icon;
                  return (
                    <motion.div
                      key={tab.href}
                      initial={false}
                      animate={{ width: active ? ON_W : OFF_W }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.32, ease: EASE }
                      }
                      className="relative z-[1] shrink-0"
                    >
                      <Link
                        href={tab.href}
                        aria-current={active ? 'page' : undefined}
                        aria-label={tab.label}
                        className={cn(
                          'relative flex h-full w-full items-center justify-center overflow-hidden rounded-[29px] transition-colors duration-200',
                          active
                            ? 'text-ink'
                            : 'text-[#BDB4A4] hover:text-text-primary',
                        )}
                      >
                        <motion.span
                          className="flex"
                          initial={false}
                          animate={{ y: active ? -8 : 0 }}
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: 0.32, ease: EASE }
                          }
                        >
                          <Icon
                            size={24}
                            weight={active ? 'bold' : 'regular'}
                            aria-hidden="true"
                          />
                        </motion.span>
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-2 text-center text-xs font-bold whitespace-nowrap"
                          initial={false}
                          animate={{
                            opacity: active ? 1 : 0,
                            y: active ? 0 : 10,
                          }}
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : {
                                  duration: 0.32,
                                  ease: EASE,
                                  delay: active ? 0.06 : 0,
                                }
                          }
                        >
                          {tab.label}
                        </motion.span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        <div className="relative pointer-events-auto">
          <AnimatePresence>
            {quickOpen && (
              <motion.section
                id="quick-actions"
                aria-label="クイック操作"
                initial={{ opacity: 0, y: 16, scale: 0.92, rotate: 2 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 30 }
                }
                style={{ originX: 1, originY: 1 }}
                className="absolute right-0 bottom-[calc(100%+16px)] w-[248px] p-2 rounded-[26px] bg-paper text-ink shadow-[0_18px_40px_rgba(0,0,0,0.5)] flex flex-col gap-0.5"
              >
                <p className="mx-3.5 mt-1 mb-1.5 font-mono text-[11px] tracking-[0.15em] text-ink-muted">
                  QUICK
                </p>
                {QUICK_ACTIONS.map((action, index) => {
                  const Icon = action.icon;
                  return (
                    <motion.div
                      key={action.href}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + index * 0.05 }}
                    >
                      <Link
                        href={action.href}
                        className="h-12 px-3.5 rounded-2xl flex items-center gap-3 text-[15px] font-bold text-ink hover:bg-paper-light focus-visible:outline-accent"
                      >
                        <Icon
                          size={20}
                          className="text-accent"
                          aria-hidden="true"
                        />
                        {action.label}
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.section>
            )}
          </AnimatePresence>

          <motion.button
            ref={fabRef}
            type="button"
            onClick={() => setQuickOpen((open) => !open)}
            aria-label={
              quickOpen ? 'クイック操作を閉じる' : 'クイック操作を開く'
            }
            aria-expanded={quickOpen}
            aria-controls="quick-actions"
            whileTap={{ scale: 0.92 }}
            initial={false}
            animate={{
              width: fabSize,
              height: fabSize,
              rotate: quickOpen ? 45 : 0,
              backgroundColor: quickOpen
                ? 'rgba(142, 47, 53, 1)'
                : 'rgba(42, 38, 34, 0.78)',
            }}
            transition={spring}
            className="rounded-full flex items-center justify-center text-text-primary backdrop-blur-[18px] backdrop-saturate-[1.3] shadow-[inset_0_1px_0_rgba(239,230,210,0.08),0_12px_32px_rgba(0,0,0,0.45)]"
          >
            <PlusIcon size={24} weight="bold" aria-hidden="true" />
          </motion.button>
        </div>
      </div>
    </>
  );
}
