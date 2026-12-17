# Solana native SOL reconciliation

Ajolopeso · José Roberto de la Vega Arvizu

This dependency-free module checks a native SOL transfer against an order's
recipient, unique Solana Pay reference and exact amount in lamports. It supports
raw legacy and version-0 transaction messages. It never signs or broadcasts.

## Run the tests

From the repository root, with Node.js 20 or later:

```sh
node --test test/reconcile.test.mjs
```

## Integrate

```js
import { fetchAndReconcile } from "./src/reconcile.mjs";

const result = await fetchAndReconcile(
  process.env.SOLANA_RPC_URL,
  transactionSignature,
  {
    recipient: order.recipient,
    reference: order.reference,
    lamports: order.lamports, // positive integer as a decimal string
    expiresAt: order.expiresAt, // optional Unix seconds
  },
);
if (result.verified) {
  // Atomically record the signature and fulfill the order once in your database.
}
```

Use a trusted RPC for the intended cluster. The helper requests finalized
transactions with raw JSON encoding. It checks the transfer instruction, the
reference in that instruction, the exact amount, successful execution and the
recipient's net balance increase. It rejects unavailable or unsafe balance
numbers. When expiry is set, the transaction must have a known block time
within the deadline.

Store the order reference and expected amount on your server. Enforce uniqueness
of both the reference and transaction signature in durable storage, and make
fulfillment idempotent. A successful check alone does not prevent replay.
The caller is responsible for cluster selection and RPC trust. The module does
not support SPL tokens, inner instructions, refunds or production custody.
The public quote lab remains a separate Devnet demonstration.
