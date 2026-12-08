import type {
  CastCredit,
  ContentCredits,
  StaffCredit,
  StaffRole,
} from '@/types';
import type { TmdbCreator, TmdbCredits } from '@/types/tmdb';

const PROFILE_IMAGE_BASE = 'https://image.tmdb.org/t/p/w185';

/** 詳細画面に出す出演者の最大人数 */
export const MAX_CAST = 12;
/** 1 つの役割に並べる名前の最大数 */
const MAX_NAMES_PER_ROLE = 3;
/** 主演として出す人数 (出演の先頭から) */
const LEAD_COUNT = 2;

/** TMDb の crew.job → 表示する役割 */
const JOB_TO_ROLE: Record<string, StaffRole> = {
  Director: '監督',
  Screenplay: '脚本',
  Writer: '脚本',
  Novel: '原作',
  'Comic Book': '原作',
  Book: '原作',
  'Original Story': '原作',
  Author: '原作',
  'Original Music Composer': '音楽',
  Music: '音楽',
};

const ROLE_ORDER: StaffRole[] = [
  '主演',
  '監督',
  '制作',
  '脚本',
  '原作',
  '音楽',
];

/**
 * Route Handler 用: TMDb の credits を画面で使う分だけに絞る。
 * crew は数百件になることがあるので、クライアントへ送る前に落とす。
 */
export function slimCredits(credits: TmdbCredits): TmdbCredits {
  return {
    cast: [...credits.cast]
      .sort((a, b) => a.order - b.order)
      .slice(0, MAX_CAST)
      .map(({ id, name, character, profile_path, order }) => ({
        id,
        name,
        character,
        profile_path,
        order,
      })),
    crew: credits.crew
      .filter((c) => c.job in JOB_TO_ROLE)
      .map(({ id, name, job }) => ({ id, name, job })),
  };
}

/** TMDb の credits (と TV の created_by) → 画面用のクレジット */
export function mapCredits(
  credits: TmdbCredits | undefined,
  createdBy: TmdbCreator[] = [],
): ContentCredits | undefined {
  if (!credits && createdBy.length === 0) return undefined;

  const castSource = [...(credits?.cast ?? [])]
    .sort((a, b) => a.order - b.order)
    .slice(0, MAX_CAST);

  const cast: CastCredit[] = castSource.map((c) => ({
    id: c.id,
    name: c.name,
    character: c.character,
    photoUrl: c.profile_path ? `${PROFILE_IMAGE_BASE}${c.profile_path}` : null,
  }));

  const namesByRole = new Map<StaffRole, string[]>();
  const add = (role: StaffRole, name: string) => {
    const names = namesByRole.get(role) ?? [];
    if (names.includes(name) || names.length >= MAX_NAMES_PER_ROLE) return;
    namesByRole.set(role, [...names, name]);
  };

  for (const c of castSource.slice(0, LEAD_COUNT)) add('主演', c.name);
  for (const c of createdBy) add('制作', c.name);
  for (const c of credits?.crew ?? []) {
    const role = JOB_TO_ROLE[c.job];
    if (role) add(role, c.name);
  }

  const staff: StaffCredit[] = ROLE_ORDER.flatMap((role) => {
    const names = namesByRole.get(role);
    return names ? [{ role, names }] : [];
  });

  if (cast.length === 0 && staff.length === 0) return undefined;
  return { cast, staff };
}
