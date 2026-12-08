import { rpc } from '@/lib/rpc/client';

import type { RpcCall } from '@/lib/rpc/client';

/** API 層に注入する RPC 関数 (テストでは vi.mock で差し替える) */
export function useRpc(): RpcCall {
  return rpc;
}
