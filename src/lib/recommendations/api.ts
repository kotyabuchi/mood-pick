import type { RpcCall } from '@/lib/rpc/client';
import type { ContentDetail, ContentType } from '@/types';

interface SendRecommendationsParams {
  toUserIds: string[];
  content: ContentDetail;
  contentType: ContentType;
  message?: string;
}

function normalizeContentType(type: ContentType): 'movie' | 'tv' {
  return type === 'anime' ? 'tv' : type;
}

export function createRecommendationsApi(call: RpcCall) {
  async function sendRecommendations(
    _fromUserId: string,
    params: SendRecommendationsParams,
  ): Promise<void> {
    const { toUserIds, content, contentType, message } = params;
    await call('recommendations.send', {
      toUserIds,
      content: {
        tmdb_id: content.tmdbId,
        content_type: normalizeContentType(contentType),
        title: content.title,
        poster_url: content.posterUrl,
        year: content.year,
        genre: content.genre,
        runtime: content.runtime,
      },
      message: message || null,
    });
  }

  return { sendRecommendations };
}
