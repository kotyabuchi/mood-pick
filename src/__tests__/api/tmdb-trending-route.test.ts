import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from '@/app/api/tmdb/trending/route';

function movie(id: number) {
  return {
    id,
    media_type: 'movie',
    title: `映画${id}`,
    original_title: `Movie ${id}`,
    original_language: 'en',
    poster_path: `/p${id}.jpg`,
    release_date: '2026-11-01',
    overview: '長いあらすじ',
    genre_ids: [28],
    vote_average: 7.5,
    popularity: 100,
    backdrop_path: '/b.jpg',
  };
}

describe('GET /api/tmdb/trending', () => {
  beforeEach(() => {
    vi.stubEnv('TMDB_API_KEY', 'test-key');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('週間トレンドの上位10件だけを必要な項目に絞って返す', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          page: 1,
          results: Array.from({ length: 20 }, (_, i) => movie(i + 1)),
          total_pages: 1,
          total_results: 20,
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await GET();
    const body = await res.json();

    expect(String(fetchMock.mock.calls[0][0])).toContain(
      '/trending/movie/week',
    );
    expect(body.results).toHaveLength(10);
    expect(body.results[0]).toEqual({
      id: 1,
      media_type: 'movie',
      title: '映画1',
      original_title: 'Movie 1',
      original_language: 'en',
      poster_path: '/p1.jpg',
      release_date: '2026-11-01',
      overview: '',
      genre_ids: [28],
      vote_average: 7.5,
    });
  });

  it('TMDb がエラーならそのステータスを返す', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status_message: 'Invalid API key' }), {
          status: 401,
        }),
      ),
    );
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it('APIキーが無ければ 500', async () => {
    vi.stubEnv('TMDB_API_KEY', '');
    const res = await GET();
    expect(res.status).toBe(500);
  });
});
