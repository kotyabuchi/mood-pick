import { useCallback, useMemo, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'mood-pick:list-provider-filter';
const EMPTY_SNAPSHOT = '[]';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

function getServerSnapshot(): string {
  return EMPTY_SNAPSHOT;
}

function parseIds(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeIds(ids: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // プライベートブラウズ等で保存できなくても絞り込み自体は動かす
  }
  for (const listener of listeners) listener();
}

/**
 * マイリストの配信サービス絞り込み。選んだサービスは端末に保存し、次回も復元する。
 */
export function useProviderFilter() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const selectedIds = useMemo(() => parseIds(raw), [raw]);

  const toggle = useCallback(
    (id: string) => {
      writeIds(
        selectedIds.includes(id)
          ? selectedIds.filter((selected) => selected !== id)
          : [...selectedIds, id],
      );
    },
    [selectedIds],
  );

  const clear = useCallback(() => writeIds([]), []);

  return { selectedIds, toggle, clear };
}
