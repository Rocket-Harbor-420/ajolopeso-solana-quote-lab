import { fetchAndReconcile } from "../src/reconcile.mjs";

// Fetch the authoritative order before checking a caller-provided signature.
export async function reconcileOrder(store, orderId, signature, rpcUrl, fetchImpl = fetch) {
  const order = store.getOrder(orderId);
  if (!order) return { verified: false, reason: "unknown_order" };
  const result = await fetchAndReconcile(rpcUrl, signature, order, fetchImpl);
  if (!result.verified) return result;
  return { ...result, ...store.recordVerified(orderId, result) };
}
