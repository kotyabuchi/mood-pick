import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TrendingTop10 } from '@/components/search/trending-top10';

import type { Content } from '@/types';

function makeItem(id: number, title: string): Content {
  return {
    id: `tmdb-movie-${id}`,
    tmdbId: id,
    title,
    type: 'movie',
    posterUrl: '/no-poster.svg',
    year: 2026,
    synopsis: '',
    moodTags: [],
    attentionLevel: 'focused',
    streaming: [],
  };
}

const items = [makeItem(1, '作品A'), makeItem(2, '作品B')];

describe('TrendingTop10', () => {
  it('順位付きで作品が並び、詳細へリンクする', () => {
    render(
      <TrendingTop10
        items={items}
        isLoading={false}
        isError={false}
        isAdded={() => false}
        onAddPress={vi.fn()}
      />,
    );
    expect(screen.getByText('今週の話題作')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('作品B').closest('a')).toHaveAttribute(
      'href',
      '/detail/2?type=movie',
    );
  });

  it('＋を押すと onAddPress に作品が渡り、追加済みにはボタンが出ない', () => {
    const onAddPress = vi.fn();
    render(
      <TrendingTop10
        items={items}
        isLoading={false}
        isError={false}
        isAdded={(item) => item.tmdbId === 2}
        onAddPress={onAddPress}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: '作品Aを見たいに追加' }),
    );
    expect(onAddPress).toHaveBeenCalledWith(items[0]);
    expect(
      screen.queryByRole('button', { name: '作品Bを見たいに追加' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText('作品Bは追加済み')).toBeInTheDocument();
  });

  it('読み込み中はスケルトンを出す', () => {
    render(
      <TrendingTop10
        items={undefined}
        isLoading
        isError={false}
        isAdded={() => false}
        onAddPress={vi.fn()}
      />,
    );
    expect(screen.getAllByTestId('trending-skeleton')).toHaveLength(5);
  });

  it('エラー時はセクションごと出さない', () => {
    const { container } = render(
      <TrendingTop10
        items={undefined}
        isLoading={false}
        isError
        isAdded={() => false}
        onAddPress={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
