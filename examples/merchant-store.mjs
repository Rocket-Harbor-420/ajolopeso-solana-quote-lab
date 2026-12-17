import { DatabaseSync } from "node:sqlite";

// Example persistence boundary. Call recordVerified only with the result of
// fetchAndReconcile against a trusted RPC, never with client-supplied JSON.
export class MerchantStore {
  #db;
  constructor(path) {
    this.#db = new DatabaseSync(path);
    this.#db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
        recipient TEXT NOT NULL, lamports TEXT NOT NULL, expires_at INTEGER,
        signature TEXT UNIQUE
      );
      CREATE TABLE IF NOT EXISTS fulfillment_outbox (
        order_id TEXT PRIMARY KEY REFERENCES orders(id),
        signature TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL
      );
    `);
  }
  createOrder({ id, reference, recipient, lamports, expiresAt = null }) {
    if (typeof id !== "string" || !id.trim() || typeof reference !== "string" ||
        typeof recipient !== "string" || typeof lamports !== "string" ||
        !/^[1-9][0-9]*$/.test(lamports) ||
        (expiresAt !== null && !Number.isSafeInteger(expiresAt))) throw new Error("invalid_order");
    this.#db.prepare("INSERT INTO orders(id, reference, recipient, lamports, expires_at) VALUES (?, ?, ?, ?, ?)")
      .run(id, reference, recipient, lamports, expiresAt);
  }
  getOrder(id) {
    const row = this.#db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
    if (!row) return null;
    return { id: row.id, reference: row.reference, recipient: row.recipient,
      lamports: row.lamports, ...(row.expires_at === null ? {} : { expiresAt: row.expires_at }),
      signature: row.signature };
  }
  recordVerified(id, result) {
    if (!result?.verified || typeof result.signature !== "string" || !result.signature) throw new Error("unverified");
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const order = this.getOrder(id);
      if (!order || order.reference !== result.reference || order.recipient !== result.recipient ||
          order.lamports !== result.lamports) throw new Error("order_mismatch");
      if (order.signature) {
        if (order.signature !== result.signature) throw new Error("order_already_paid");
        this.#db.exec("COMMIT");
        return { status: "already_recorded" };
      }
      this.#db.prepare("UPDATE orders SET signature = ? WHERE id = ?").run(result.signature, id);
      this.#db.prepare("INSERT INTO fulfillment_outbox(order_id, signature, created_at) VALUES (?, ?, ?)")
        .run(id, result.signature, new Date().toISOString());
      this.#db.exec("COMMIT");
      return { status: "recorded" };
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }
  pendingFulfillment() {
    return this.#db.prepare("SELECT order_id, signature, created_at FROM fulfillment_outbox ORDER BY created_at").all();
  }
  close() { this.#db.close(); }
}
