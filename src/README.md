# Solana native SOL reconciliation

Ajolopeso · José Roberto de la Vega Arvizu

This dependency-free module checks a native SOL transfer against an order's
recipient, unique Solana Pay reference and exact amount in lamports. It supports
raw legacy and version-0 transaction messages. It never signs or broadcasts.

## Run the tests

From the repository root, with Node.js 22.13 or later:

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

## Merchant persistence example

The examples use the built-in SQLite module in Node.js 22.13 or later.
`examples/merchant-store.mjs` stores orders, prevents reuse of a signature,
and creates one fulfillment outbox entry in the same transaction.
`examples/reconcile-order.mjs` reads the stored order before querying the RPC
and recording the verified result.

The outbox is a durable handoff. A real fulfillment consumer must track
delivery and make its external effects idempotent. The example does not send
goods or implement a production payment service.

```sh
node --test test/*.test.mjs
```

## Local Solana runtime integration test

The optional LiteSVM test signs and executes a system transfer in a local
Solana virtual machine, then checks the resulting receipt with the SDK.
It uses virtual lamports and does not contact Devnet or Mainnet. GitHub Actions
runs this test on Ubuntu with Node 24.

```sh
npm ci --ignore-scripts --prefix integration/litesvm
node --test integration/litesvm/transfer.test.mjs
```

The LiteSVM native package requires a supported Linux or macOS architecture.
