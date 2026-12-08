import { describe, expect, it } from 'vitest';

import { MAX_CAST, mapCredits, slimCredits } from '@/lib/tmdb/credits';

import type { TmdbCastMember, TmdbCredits } from '@/types/tmdb';

const cast = (id: number, order: number, extra?: Partial<TmdbCastMember>) => ({
  id,
  name: `俳優${id}`,
  character: `役${id}`,
  profile_path: `/p${id}.jpg`,
  order,
  ...extra,
});

describe('slimCredits', () => {
  it('出演は order 順に最大人数まで、スタッフは使う職種だけ残す', () => {
    const credits: TmdbCredits = {
      cast: Array.from({ length: 20 }, (_, i) => cast(100 - i, 19 - i)),
      crew: [
        { id: 1, name: '監督A', job: 'Director' },
        { id: 2, name: '照明B', job: 'Gaffer' },
        { id: 3, name: '作曲C', job: 'Original Music Composer' },
      ],
    };
    const slim = slimCredits(credits);
    expect(slim.cast).toHaveLength(MAX_CAST);
    expect(slim.cast[0].order).toBe(0);
    expect(slim.crew.map((c) => c.job)).toEqual([
      'Director',
      'Original Music Composer',
    ]);
  });

  it('余計なフィールドを落とす', () => {
    const slim = slimCredits({
      cast: [{ ...cast(1, 0), popularity: 9 } as TmdbCastMember],
      crew: [
        {
          id: 1,
          name: '監督A',
          job: 'Director',
          department: 'Directing',
        } as TmdbCredits['crew'][number],
      ],
    });
    expect(Object.keys(slim.cast[0]).sort()).toEqual(
      ['character', 'id', 'name', 'order', 'profile_path'].sort(),
    );
    expect(Object.keys(slim.crew[0]).sort()).toEqual(['id', 'job', 'name']);
  });
});

describe('mapCredits', () => {
  it('credits も created_by も無ければ undefined', () => {
    expect(mapCredits(undefined)).toBeUndefined();
    expect(mapCredits({ cast: [], crew: [] })).toBeUndefined();
  });

  it('主演は出演の先頭2名、役割は決まった順に並ぶ', () => {
    const result = mapCredits({
      cast: [cast(2, 1), cast(1, 0), cast(3, 2)],
      crew: [
        { id: 10, name: '作曲家', job: 'Original Music Composer' },
        { id: 11, name: '脚本家', job: 'Screenplay' },
        { id: 12, name: '監督', job: 'Director' },
        { id: 13, name: '作家', job: 'Novel' },
      ],
    });
    expect(result?.staff).toEqual([
      { role: '主演', names: ['俳優1', '俳優2'] },
      { role: '監督', names: ['監督'] },
      { role: '脚本', names: ['脚本家'] },
      { role: '原作', names: ['作家'] },
      { role: '音楽', names: ['作曲家'] },
    ]);
    expect(result?.cast.map((c) => c.id)).toEqual([1, 2, 3]);
  });

  it('同じ人が Screenplay と Writer で重複しても1回だけ出す', () => {
    const result = mapCredits({
      cast: [],
      crew: [
        { id: 1, name: '脚本家', job: 'Screenplay' },
        { id: 1, name: '脚本家', job: 'Writer' },
        { id: 2, name: '共同脚本', job: 'Writer' },
      ],
    });
    expect(result?.staff).toEqual([
      { role: '脚本', names: ['脚本家', '共同脚本'] },
    ]);
  });

  it('TV のクリエイターは「制作」として出す', () => {
    const result = mapCredits({ cast: [cast(1, 0)], crew: [] }, [
      { id: 5, name: 'クリエイター' },
    ]);
    expect(result?.staff).toContainEqual({
      role: '制作',
      names: ['クリエイター'],
    });
  });

  it('写真が無い出演者は photoUrl が null', () => {
    const result = mapCredits({
      cast: [cast(1, 0), cast(2, 1, { profile_path: null })],
      crew: [],
    });
    expect(result?.cast[0].photoUrl).toBe(
      'https://image.tmdb.org/t/p/w185/p1.jpg',
    );
    expect(result?.cast[1].photoUrl).toBeNull();
  });
});
