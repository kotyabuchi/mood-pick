'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';

import { AdmittedStamp } from '@/components/ticket/admitted-stamp';

import type { ReactNode } from 'react';

interface TicketToast {
  id: number;
  message: string;
  /** ADMITTED のスタンプを押す */
  stamp?: boolean;
}

interface TicketToastContextValue {
  showToast: (toast: Omit<TicketToast, 'id'>) => void;
}

const TicketToastContext = createContext<TicketToastContextValue | null>(null);

const TOAST_DURATION_MS = 2600;

/** 紙の小片が下から差し込まれるトースト */
export function TicketToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<TicketToast | null>(null);
  const nextId = useRef(0);

  const showToast = useCallback((next: Omit<TicketToast, 'id'>) => {
    nextId.current += 1;
    setToast({ ...next, id: nextId.current });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <TicketToastContext.Provider value={value}>
      {children}
      <output
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+104px)] z-[70] flex justify-center lg:bottom-8"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ y: 24, opacity: 0, rotate: -1.5 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: 12, opacity: 0, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="theme-paper flex w-full max-w-md items-center gap-3 rounded-sm bg-paper px-4 py-3.5 text-ink shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
            >
              {toast.stamp && (
                <AdmittedStamp animateIn className="text-xs py-0.5 px-2" />
              )}
              <span className="text-sm font-bold">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </output>
    </TicketToastContext.Provider>
  );
}

const noop: TicketToastContextValue = { showToast: () => {} };

export function useTicketToast(): TicketToastContextValue {
  return useContext(TicketToastContext) ?? noop;
}
