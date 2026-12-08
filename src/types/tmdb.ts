/** TMDb search/multi のレスポンス項目（映画） */
export interface TmdbSearchMovieResult {
  id: number;
  media_type: 'movie';
  title: string;
  original_title: string;
  original_language: string;
  poster_path: string | null;
  release_date: string;
  overview: string;
  genre_ids: number[];
  vote_average: number;
}

/** TMDb search/multi のレスポンス項目（TV） */
export interface TmdbSearchTvResult {
  id: number;
  media_type: 'tv';
  name: string;
  original_name: string;
  original_language: string;
  poster_path: string | null;
  first_air_date: string;
  overview: string;
  genre_ids: number[];
  vote_average: number;
}

/** TMDb search/multi のレスポンス項目（人物 - フィルタアウト用） */
export interface TmdbSearchPersonResult {
  id: number;
  media_type: 'person';
  name: string;
}

export type TmdbSearchMultiResult =
  | TmdbSearchMovieResult
  | TmdbSearchTvResult
  | TmdbSearchPersonResult;

/** ページネーション付きレスポンス */
export interface TmdbPaginatedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

/** 映画詳細 */
export interface TmdbMovieDetail {
  id: number;
  title: string;
  original_language: string;
  poster_path: string | null;
  release_date: string;
  overview: string;
  runtime: number | null;
  genres: { id: number; name: string }[];
  vote_average: number;
  /** append_to_response=credits で付与 (Route Handler で必要な分だけに絞る) */
  credits?: TmdbCredits;
}

/** TV詳細 */
export interface TmdbTvDetail {
  id: number;
  name: string;
  original_language: string;
  poster_path: string | null;
  first_air_date: string;
  overview: string;
  episode_run_time: number[];
  genres: { id: number; name: string }[];
  vote_average: number;
  number_of_seasons: number;
  number_of_episodes: number;
  created_by?: TmdbCreator[];
  /** append_to_response=credits で付与 (Route Handler で必要な分だけに絞る) */
  credits?: TmdbCredits;
}

/** TV のクリエイター */
export interface TmdbCreator {
  id: number;
  name: string;
}

/** クレジットの出演者 */
export interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

/** クレジットのスタッフ */
export interface TmdbCrewMember {
  id: number;
  name: string;
  job: string;
}

/** credits レスポンス */
export interface TmdbCredits {
  cast: TmdbCastMember[];
  crew: TmdbCrewMember[];
}

/** Watch Provider 個別プロバイダ */
export interface TmdbWatchProvider {
  logo_path: string;
  provider_id: number;
  provider_name: string;
  display_priority: number;
}

/** Watch Provider リージョン別データ */
export interface TmdbWatchProviderRegion {
  link: string;
  flatrate?: TmdbWatchProvider[];
  rent?: TmdbWatchProvider[];
  buy?: TmdbWatchProvider[];
}

/** Watch Providers APIレスポンス */
export interface TmdbWatchProvidersResponse {
  id: number;
  results: Record<string, TmdbWatchProviderRegion>;
}
