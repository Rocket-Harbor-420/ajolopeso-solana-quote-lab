import test from "node:test";
import assert from "node:assert/strict";
import { decodeBase58, reconcileTransaction, fetchAndReconcile } from "../src/reconcile.mjs";
import { MerchantStore } from "../examples/merchant-store.mjs";
import { reconcileOrder } from "../examples/reconcile-order.mjs";

const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function encode(bytes) {
  let n = 0n;
  for (const byte of bytes) n = (n << 8n) | BigInt(byte);
  let result = "";
  while (n) { result = alphabet[Number(n % 58n)] + result; n /= 58n; }
  let zeros = 0;
  while (bytes[zeros] === 0) zeros++;
  return "1".repeat(zeros) + result;
}
const key = (byte) => encode(new Uint8Array(32).fill(byte));
const signature = encode(new Uint8Array(64).fill(8));
const request = { recipient: key(2), reference: key(3), lamports: "1000", expiresAt: 200 };
function fixture() {
  return { blockTime: 150, meta: { err: null, preBalances: [5000, 100, 0, 1], postBalances: [4000, 1100, 0, 1] }, transaction: {
    signatures: [signature],
    message: { accountKeys: [key(1), key(2), key(3), "1".repeat(32)],
      instructions: [{ programIdIndex: 3, accounts: [0, 1, 2],
        data: encode(Uint8Array.from([2, 0, 0, 0, 232, 3, 0, 0, 0, 0, 0, 0])) }] }
  } };
}

test("decodes base58 including leading zero bytes", () => {
  assert.deepEqual([...decodeBase58(encode([0, 0, 1, 255]))], [0, 0, 1, 255]);
  assert.throws(() => decodeBase58("0"));
});
test("matches the reference and recipient on the same system transfer", () => {
  assert.equal(reconcileTransaction(fixture(), request).verified, true);
  const tx = fixture();
  tx.transaction.message.instructions[0].accounts = [0, 1];
  assert.equal(reconcileTransaction(tx, request).reason, "no_matching_transfer");
});
test("rejects failed, expired, incorrect and duplicate transfers", () => {
  const failed = fixture(); failed.meta.err = { InstructionError: [] };
  assert.equal(reconcileTransaction(failed, request).reason, "transaction_failed");
  assert.equal(reconcileTransaction(fixture(), { ...request, expiresAt: 100 }).reason, "expired_or_unknown_time");
  assert.equal(reconcileTransaction(fixture(), { ...request, lamports: "999" }).reason, "amount_mismatch");
  const reversed = fixture(); reversed.meta.postBalances[1] = 100;
  assert.equal(reconcileTransaction(reversed, request).reason, "recipient_balance_mismatch");
  const duplicate = fixture();
  duplicate.transaction.message.instructions.push(duplicate.transaction.message.instructions[0]);
  assert.equal(reconcileTransaction(duplicate, request).reason, "ambiguous_transfer");
  assert.equal(reconcileTransaction(fixture(), { ...request, lamports: "1.5" }).reason, "invalid_request");
});
test("resolves versioned transaction lookup addresses", () => {
  const tx = fixture();
  tx.transaction.message.accountKeys = [key(1), key(2), "1".repeat(32)];
  tx.meta.loadedAddresses = { writable: [], readonly: [key(3)] };
  tx.transaction.message.instructions[0] = {
    programIdIndex: 2, accounts: [0, 1, 3],
    data: encode(Uint8Array.from([2, 0, 0, 0, 232, 3, 0, 0, 0, 0, 0, 0])),
  };
  assert.equal(reconcileTransaction(tx, request).verified, true);
});
test("RPC requests finalized raw transactions and checks returned signature", async () => {
  const rpc = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.params[1].commitment, "finalized");
    assert.equal(body.params[1].encoding, "json");
    return { ok: true, json: async () => ({ result: fixture() }) };
  };
  assert.equal((await fetchAndReconcile("https://example.invalid", signature, request, rpc)).verified, true);
  const other = encode(new Uint8Array(64).fill(9));
  assert.equal((await fetchAndReconcile("https://example.invalid", other, request, rpc)).reason, "signature_mismatch");
  await assert.rejects(fetchAndReconcile("https://example.invalid", signature, request, async () => ({ ok: false })), /rpc_http_error/);
});

test("stored order drives verification and repeated checks create one job", async () => {
  const store = new MerchantStore(":memory:");
  const rpc = async () => ({ ok: true, json: async () => ({ result: fixture() }) });
  try {
    store.createOrder({ id: "order", ...request });
    assert.equal((await reconcileOrder(store, "missing", signature, "https://example.invalid", rpc)).reason, "unknown_order");
    assert.equal((await reconcileOrder(store, "order", signature, "https://example.invalid", rpc)).status, "recorded");
    assert.equal((await reconcileOrder(store, "order", signature, "https://example.invalid", rpc)).status, "already_recorded");
    assert.equal(store.pendingFulfillment().length, 1);
  } finally { store.close(); }
});
