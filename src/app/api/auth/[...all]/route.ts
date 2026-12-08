import { getServerContext } from '@/lib/server/context';

async function handler(request: Request): Promise<Response> {
  const { auth } = await getServerContext();
  return auth.handler(request);
}

export { handler as GET, handler as POST };
