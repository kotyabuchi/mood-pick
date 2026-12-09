import { NextResponse } from 'next/server';

import type {
  TmdbPaginatedResponse,
  TmdbSearchMovieResult,
} from '@/types/tmdb';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TOP_N = 10;

/**
 * 今週話題の映画 Top10 (TMDb trending/movie/week)
 * クライアントには上位10件の必要な項目だけ返す
 */
export async function GET() {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'TMDB_API_KEY is not configured' },
      { status: 500 },
    );
  }

  const url = new URL(`${TMDB_BASE_URL}/trending/movie/week`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('language', 'ja-JP');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: error.status_message ?? 'TMDb API error' },
        { status: response.status },
      );
    }

    const data: TmdbPaginatedResponse<TmdbSearchMovieResult> =
      await response.json();
    const results: TmdbSearchMovieResult[] = data.results
      .slice(0, TOP_N)
      .map((item) => ({
        id: item.id,
        media_type: 'movie',
        title: item.title,
        original_title: item.original_title,
        original_language: item.original_language,
        poster_path: item.poster_path,
        release_date: item.release_date,
        overview: '',
        genre_ids: item.genre_ids,
        vote_average: item.vote_average,
      }));

    return NextResponse.json(
      { results },
      {
        headers: {
          'Cache-Control':
            'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return NextResponse.json({ error: 'Request timeout' }, { status: 504 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
