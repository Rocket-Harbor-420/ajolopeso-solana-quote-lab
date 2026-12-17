import test from "node:test";
import assert from "node:assert/strict";
import {
  AccountRole, appendTransactionMessageInstruction, compileTransactionMessage,
  createTransactionMessage, generateKeyPairSigner, lamports, pipe,
  setTransactionMessageFeePayerSigner, signTransactionMessageWithSigners,
} from "@solana/kit";
import { getTransferSolInstruction } from "@solana-program/system";
import { FailedTransactionMetadata, LiteSVM } from "litesvm";
import { reconcileTransaction } from "../../src/reconcile.mjs";

const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = "";
  while (n) { out = alphabet[Number(n % 58n)] + out; n /= 58n; }
  let zeros = 0;
  while (bytes[zeros] === 0) zeros++;
  return "1".repeat(zeros) + out;
}

test("a signed system transfer executed by LiteSVM reconciles", async () => {
  const svm = new LiteSVM();
  const payer = await generateKeyPairSigner();
  const recipient = await generateKeyPairSigner();
  const reference = await generateKeyPairSigner();
  const drop = svm.airdrop(payer.address, lamports(2_000_000_000n));
  assert.ok(!(drop instanceof FailedTransactionMetadata));
  const transfer = getTransferSolInstruction({
    source: payer, destination: recipient.address, amount: lamports(1_000_000n),
  });
  const instruction = { ...transfer, accounts: [
    ...transfer.accounts, { address: reference.address, role: AccountRole.READONLY },
  ] };
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => svm.setTransactionMessageLifetimeUsingLatestBlockhash(m),
    (m) => appendTransactionMessageInstruction(instruction, m),
  );
  const compiled = compileTransactionMessage(message);
  const signed = await signTransactionMessageWithSigners(message);
  const keys = compiled.staticAccounts;
  const balances = () => keys.map((key) => Number(svm.getBalance(key) ?? 0n));
  const before = balances();
  const result = svm.sendTransaction(signed);
  assert.ok(!(result instanceof FailedTransactionMetadata), String(result));
  const receipt = {
    meta: { err: null, preBalances: before, postBalances: balances() },
    transaction: {
      signatures: [base58(signed.signatures[payer.address])],
      message: {
        accountKeys: keys,
        instructions: compiled.instructions.map((ix) => ({
          programIdIndex: ix.programAddressIndex, accounts: ix.accountIndices, data: base58(ix.data),
        })),
      },
    },
  };
  const order = { recipient: recipient.address, reference: reference.address, lamports: "1000000" };
  assert.equal(reconcileTransaction(receipt, order).verified, true);
  assert.equal(reconcileTransaction(receipt, { ...order, lamports: "999999" }).reason, "amount_mismatch");
  assert.equal(svm.getBalance(recipient.address), 1_000_000n);
});
