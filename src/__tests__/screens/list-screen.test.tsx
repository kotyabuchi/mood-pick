import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ListPage from '@/app/(main)/list/page';

import type { WatchlistItem, WatchProviderSummary } from '@/types';

vi.mock('@/components/layout/header-actions', () => ({
  HeaderActions: () => null,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

vi.mock('@/context/auth-context', () => ({
  useAuth: () => ({
    user: { id: 'test', email: 'test@test.com' },
    signOut: vi.fn(),
  }),
}));

vi.mock('@/hooks/use-rpc', () => ({
  useRpc: () => vi.fn(),
}));

const makeItem = (overrides: Partial<WatchlistItem>): WatchlistItem => ({
  id: 'tmdb-movie-1',
  watchlistId: 'wl-1',
  tmdbId: 1,
  title: 'テスト映画',
  type: 'movie',
  posterUrl: '/poster.jpg',
  year: 2024,
  genre: 'アクション',
  runtime: 120,
  synopsis: 'テスト',
  moodTags: ['excited'],
  attentionLevel: 'focused',
  streaming: [],
  status: 'want',
  memo: null,
  rating: null,
  review: null,
  watchedAt: null,
  droppedAt: null,
  createdAt: '2025-01-01T00:00:00Z',
  ...overrides,
});

const wantItems = [makeItem({ status: 'want' })];
const watchingItems = [
  makeItem({
    id: 'tmdb-movie-2',
    watchlistId: 'wl-2',
    tmdbId: 2,
    title: '視聴中映画',
    status: 'watching',
  }),
];
const watchedItems = [
  makeItem({
    id: 'tmdb-movie-3',
    watchlistId: 'wl-3',
    tmdbId: 3,
    title: '見た映画',
    status: 'watched',
    watchedAt: '2025-06-01T00:00:00Z',
  }),
];

const mockUseWatchlist = vi.fn();
const mockUseWatchlistStats = vi
  .fn()
  .mockReturnValue({ data: { want: 1, watching: 1, watched: 1, dropped: 0 } });

const NETFLIX: WatchProviderSummary = {
  id: 'Netflix',
  name: 'Netflix',
  logoPath: '/netflix.png',
};
const PRIME: WatchProviderSummary = {
  id: 'Amazon Prime Video',
  name: 'Amazon Prime Video',
  logoPath: '/prime.png',
};

const mockProviders = new Map<string, WatchProviderSummary[]>();
const mockProvidersLoading = { value: false };

vi.mock('@/hooks/use-list-watch-providers', () => ({
  useListWatchProviders: (items: WatchlistItem[]) => {
    const providersByItem = new Map<string, WatchProviderSummary[]>();
    for (const item of items) {
      providersByItem.set(
        item.watchlistId,
        mockProviders.get(item.watchlistId) ?? [],
      );
    }
    return { providersByItem, isLoading: mockProvidersLoading.value };
  },
}));

vi.mock('@/hooks/use-watchlist', () => ({
  useWatchlist: (...args: unknown[]) => mockUseWatchlist(...args),
  useWatchlistStats: () => mockUseWatchlistStats(),
}));

function setupMockWatchlist() {
  mockUseWatchlist.mockImplementation(
    (status: string, options?: { sortBy?: string }) => {
      if (status === 'want')
        return { data: wantItems, isLoading: false, sortBy: options?.sortBy };
      if (status === 'watching')
        return {
          data: watchingItems,
          isLoading: false,
          sortBy: options?.sortBy,
        };
      if (status === 'watched')
        return {
          data: watchedItems,
          isLoading: false,
          sortBy: options?.sortBy,
        };
      return { data: [], isLoading: false };
    },
  );
}

describe('ListPage — 並び替え', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('並び替えセレクタが表示される', () => {
    setupMockWatchlist();
    render(<ListPage />);

    expect(screen.getByLabelText('並び順')).toBeInTheDocument();
    expect(screen.getByDisplayValue('追加日')).toBeInTheDocument();
  });

  it('「見たい」タブでは「追加日」「タイトル」の2オプションが表示される', () => {
    setupMockWatchlist();
    render(<ListPage />);

    const select = screen.getByLabelText('並び順');
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(2);
    expect(options[0].textContent).toBe('追加日');
    expect(options[1].textContent).toBe('タイトル');
  });

  it('「見た」タブに切り替えると「視聴日」オプションが追加される', async () => {
    setupMockWatchlist();
    const user = userEvent.setup();
    render(<ListPage />);

    await user.click(screen.getByRole('tab', { name: /^見た \d/ }));

    const select = screen.getByLabelText('並び順');
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(3);
    expect(options[2].textContent).toBe('視聴日');
  });

  it('「見た」タブのデフォルトソートは「視聴日」', async () => {
    setupMockWatchlist();
    const user = userEvent.setup();
    render(<ListPage />);

    await user.click(screen.getByRole('tab', { name: /^見た \d/ }));

    expect(screen.getByDisplayValue('視聴日')).toBeInTheDocument();
  });

  it('タブ切り替え時にデフォルトソートにリセットされる', async () => {
    setupMockWatchlist();
    const user = userEvent.setup();
    render(<ListPage />);

    // タイトルソートに切り替え
    await user.selectOptions(screen.getByLabelText('並び順'), 'title');
    expect(screen.getByDisplayValue('タイトル')).toBeInTheDocument();

    // 「視聴中」タブに切り替え → デフォルト「追加日」にリセット
    await user.click(screen.getByRole('tab', { name: /視聴中/ }));
    expect(screen.getByDisplayValue('追加日')).toBeInTheDocument();
  });

  it('ソート変更時にアクティブタブの useWatchlist に sortBy が渡される', async () => {
    setupMockWatchlist();
    const user = userEvent.setup();
    render(<ListPage />);

    await user.selectOptions(screen.getByLabelText('並び順'), 'title');

    // 最後の呼び出しで 'want' タブに sortBy: 'title' が渡されていること
    const wantCalls = mockUseWatchlist.mock.calls.filter(
      (call: unknown[]) => call[0] === 'want',
    );
    const lastWantCall = wantCalls[wantCalls.length - 1];
    expect(lastWantCall[1]).toEqual({ sortBy: 'title' });
  });
});

describe('ListPage — 配信サイトで絞り込み', () => {
  const filterWantItems = [
    makeItem({ watchlistId: 'wl-a', tmdbId: 10, title: 'ネトフリ映画' }),
    makeItem({ watchlistId: 'wl-b', tmdbId: 11, title: 'プライム映画' }),
    makeItem({ watchlistId: 'wl-c', tmdbId: 12, title: '両方映画' }),
    makeItem({ watchlistId: 'wl-d', tmdbId: 13, title: '配信なし映画' }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockProvidersLoading.value = false;
    mockProviders.clear();
    mockProviders.set('wl-a', [NETFLIX]);
    mockProviders.set('wl-b', [PRIME]);
    mockProviders.set('wl-c', [NETFLIX, PRIME]);
    mockUseWatchlist.mockImplementation((status: string) => {
      if (status === 'want') return { data: filterWantItems, isLoading: false };
      if (status === 'watching')
        return { data: watchingItems, isLoading: false };
      return { data: watchedItems, isLoading: false };
    });
  });

  it('リストの作品がある配信サイトだけを作品数つきで表示する', () => {
    render(<ListPage />);

    expect(
      screen.getByRole('button', { name: 'Netflix（2作品）' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Amazon Prime Video（2作品）' }),
    ).toBeInTheDocument();
  });

  it('選んだ配信サイトのどれかで見られる作品だけを表示する', async () => {
    const user = userEvent.setup();
    render(<ListPage />);

    await user.click(screen.getByRole('button', { name: 'Netflix（2作品）' }));

    expect(screen.getByText('ネトフリ映画')).toBeInTheDocument();
    expect(screen.getByText('両方映画')).toBeInTheDocument();
    expect(screen.queryByText('プライム映画')).not.toBeInTheDocument();
    expect(screen.queryByText('配信なし映画')).not.toBeInTheDocument();
    expect(screen.getByText(/Netflixで見られる 2 作品/)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Amazon Prime Video（2作品）' }),
    );
    expect(screen.getByText('プライム映画')).toBeInTheDocument();
    expect(screen.queryByText('配信なし映画')).not.toBeInTheDocument();
  });

  it('解除すると全作品に戻る', async () => {
    const user = userEvent.setup();
    render(<ListPage />);

    await user.click(screen.getByRole('button', { name: 'Netflix（2作品）' }));
    await user.click(screen.getAllByRole('button', { name: '解除' })[0]);

    expect(screen.getByText('配信なし映画')).toBeInTheDocument();
  });

  it('選んだ配信サイトを保存し、次に開いた時も復元する', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ListPage />);
    await user.click(screen.getByRole('button', { name: 'Netflix（2作品）' }));
    unmount();

    render(<ListPage />);

    expect(
      screen.getByRole('button', { name: 'Netflix（2作品）' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('プライム映画')).not.toBeInTheDocument();
  });

  it('「見た」タブには絞り込みを表示しない', async () => {
    const user = userEvent.setup();
    render(<ListPage />);

    await user.click(screen.getByRole('tab', { name: /^見た \d/ }));

    expect(
      screen.queryByRole('region', { name: '配信サイトで絞り込み' }),
    ).not.toBeInTheDocument();
  });
});
