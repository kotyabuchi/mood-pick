import { describe, expect, it } from 'vitest';

import {
  buildProviderOptions,
  filterByProviders,
  getFlatrateProviders,
  normalizeProviderName,
} from '@/lib/tmdb/watch-providers';

import type { WatchProviderSummary } from '@/types';

const provider = (
  provider_id: number,
  provider_name: string,
  display_priority: number,
) => ({
  provider_id,
  provider_name,
  display_priority,
  logo_path: `/${provider_id}.png`,
});

describe('normalizeProviderName', () => {
  it('広告付きプランの表記を外す', () => {
    expect(normalizeProviderName('Netflix Standard with Ads')).toBe('Netflix');
    expect(normalizeProviderName('Amazon Prime Video with Ads')).toBe(
      'Amazon Prime Video',
    );
    expect(normalizeProviderName('U-NEXT')).toBe('U-NEXT');
  });
});

describe('getFlatrateProviders', () => {
  it('見放題だけを display_priority 順に返し、レンタル・購入は含めない', () => {
    const result = getFlatrateProviders({
      link: '',
      flatrate: [provider(84, 'U-NEXT', 5), provider(8, 'Netflix', 1)],
      rent: [provider(10, 'Amazon Video', 2)],
    });

    expect(result.map((p) => p.name)).toEqual(['Netflix', 'U-NEXT']);
  });

  it('広告付きプランは本体にまとめ、ロゴは本体のものを使う', () => {
    const result = getFlatrateProviders({
      link: '',
      flatrate: [
        provider(1796, 'Netflix Standard with Ads', 0),
        provider(8, 'Netflix', 1),
      ],
    });

    expect(result).toEqual([
      { id: 'Netflix', name: 'Netflix', logoPath: '/8.png' },
    ]);
  });

  it('地域データが無ければ空配列', () => {
    expect(getFlatrateProviders(null)).toEqual([]);
  });
});

const NETFLIX: WatchProviderSummary = {
  id: 'Netflix',
  name: 'Netflix',
  logoPath: '/n.png',
};
const PRIME: WatchProviderSummary = {
  id: 'Prime',
  name: 'Prime',
  logoPath: '/p.png',
};
const HULU: WatchProviderSummary = {
  id: 'Hulu',
  name: 'Hulu',
  logoPath: '/h.png',
};

describe('buildProviderOptions', () => {
  it('作品数の多い順、同数なら先に出た順に並べる', () => {
    const options = buildProviderOptions([
      [HULU],
      [NETFLIX, PRIME],
      [PRIME],
      [],
    ]);

    expect(options.map((o) => [o.id, o.count])).toEqual([
      ['Prime', 2],
      ['Hulu', 1],
      ['Netflix', 1],
    ]);
  });
});

describe('filterByProviders', () => {
  const items = [
    { id: 'a', providers: [NETFLIX] },
    { id: 'b', providers: [PRIME] },
    { id: 'c', providers: [] },
  ];

  it('未選択なら全件', () => {
    expect(filterByProviders(items, (i) => i.providers, [])).toBe(items);
  });

  it('選んだサービスのどれかで見られる作品だけ残す', () => {
    const result = filterByProviders(items, (i) => i.providers, [
      'Netflix',
      'Prime',
    ]);
    expect(result.map((i) => i.id)).toEqual(['a', 'b']);
  });
});
