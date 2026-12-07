import { getServerContext } from '@/lib/server/context';

interface AvatarRouteContext {
  params: Promise<{ userId: string; file: string }>;
}

/** R2 のアバター画像を配信する (r2.dev を公開しないため Worker 経由) */
export async function GET(
  _request: Request,
  { params }: AvatarRouteContext,
): Promise<Response> {
  const { userId, file } = await params;
  const { env } = await getServerContext();
  const object = await env.AVATARS.get(`${userId}/${file}`);
  if (!object) return new Response('Not Found', { status: 404 });

  return new Response(await object.arrayBuffer(), {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'image/jpeg',
      // キーにタイムスタンプが入っているので内容は変わらない
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
