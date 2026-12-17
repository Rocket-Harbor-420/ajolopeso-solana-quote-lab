import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { MerchantStore } from "../examples/merchant-store.mjs";

test("records one payment and one fulfillment job across restarts", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "ajolo-store-"));
  const file = path.join(directory, "orders.sqlite");
  let store = new MerchantStore(file);
  try {
    const order = { id: "order-1", reference: "reference-1", recipient: "recipient", lamports: "1000" };
    const receipt = { verified: true, signature: "signature-1", ...order };
    store.createOrder(order);
    assert.deepEqual(store.recordVerified(order.id, receipt), { status: "recorded" });
    store.close();
    store = new MerchantStore(file);
    assert.deepEqual(store.recordVerified(order.id, receipt), { status: "already_recorded" });
    assert.equal(store.pendingFulfillment().length, 1);
    assert.throws(() => store.recordVerified(order.id, { ...receipt, signature: "other" }), /order_already_paid/);
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects mismatches and rolls back reuse of a signature", () => {
  const store = new MerchantStore(":memory:");
  try {
    const a = { id: "a", reference: "ref-a", recipient: "recipient", lamports: "1000" };
    const b = { ...a, id: "b", reference: "ref-b" };
    store.createOrder(a); store.createOrder(b);
    assert.throws(() => store.recordVerified("a", { verified: false }), /unverified/);
    assert.throws(() => store.recordVerified("a", { verified: true, signature: "s", ...b }), /order_mismatch/);
    store.recordVerified("a", { verified: true, signature: "s", ...a });
    assert.throws(() => store.recordVerified("b", { verified: true, signature: "s", ...b }));
    assert.equal(store.getOrder("b").signature, null);
    assert.equal(store.pendingFulfillment().length, 1);
  } finally { store.close(); }
});
