import type { WatchProviderSummary } from '@/types';
import type { TmdbWatchProviderRegion } from '@/types/tmdb';

const AD_TIER_SUFFIX = /\s+(standard\s+)?with\s+ads$/i;

/**
 * 広告付きプラン ("Netflix Standard with Ads" 等) を本体のサービスにまとめるための名前
 */
export function normalizeProviderName(name: string): string {
  return name.replace(AD_TIER_SUFFIX, '').trim();
}

/**
 * 地域データから見放題 (flatrate) の配信サービスを取り出す。
 * 広告付きプランは本体にまとめ、display_priority 順に並べる。
 */
export function getFlatrateProviders(
  region: TmdbWatchProviderRegion | null | undefined,
): WatchProviderSummary[] {
  const flatrate = [...(region?.flatrate ?? [])].sort(
    (a, b) => a.display_priority - b.display_priority,
  );
  const byId = new Map<string, WatchProviderSummary>();

  for (const provider of flatrate) {
    const name = normalizeProviderName(provider.provider_name);
    const isAdTier = name !== provider.provider_name;
    const existing = byId.get(name);
    if (!existing) {
      byId.set(name, { id: name, name, logoPath: provider.logo_path });
    } else if (!isAdTier) {
      // 広告付きプランが先に来ていたら、ロゴは本体のものに差し替える
      existing.logoPath = provider.logo_path;
    }
  }

  return [...byId.values()];
}

interface ProviderOption extends WatchProviderSummary {
  count: number;
}

/**
 * 作品ごとの配信サービスから、絞り込みの選択肢 (作品数の多い順) を作る
 */
export function buildProviderOptions(
  providerLists: WatchProviderSummary[][],
): ProviderOption[] {
  const options = new Map<string, ProviderOption>();

  for (const providers of providerLists) {
    for (const provider of providers) {
      const existing = options.get(provider.id);
      if (existing) {
        existing.count += 1;
      } else {
        options.set(provider.id, { ...provider, count: 1 });
      }
    }
  }

  // sort は安定ソートなので、同数なら最初に出てきた順のまま
  return [...options.values()].sort((a, b) => b.count - a.count);
}

/**
 * 選んだ配信サービスのどれかで見られる作品だけを残す。未選択なら全件。
 */
export function filterByProviders<T>(
  items: T[],
  getProviders: (item: T) => WatchProviderSummary[],
  selectedIds: string[],
): T[] {
  if (selectedIds.length === 0) return items;
  const selected = new Set(selectedIds);
  return items.filter((item) =>
    getProviders(item).some((provider) => selected.has(provider.id)),
  );
}

export type { ProviderOption };
