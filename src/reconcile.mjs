const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SYSTEM_PROGRAM = "11111111111111111111111111111111";

export function decodeBase58(value) {
  if (typeof value !== "string" || !value.length || value.length > 128) throw new Error("invalid_base58");
  let number = 0n;
  for (const character of value) {
    const digit = ALPHABET.indexOf(character);
    if (digit < 0) throw new Error("invalid_base58");
    number = number * 58n + BigInt(digit);
  }
  const bytes = [];
  while (number > 0n) {
    bytes.unshift(Number(number & 255n));
    number >>= 8n;
  }
  let zeros = 0;
  while (value[zeros] === "1") zeros++;
  return Uint8Array.from([...new Array(zeros).fill(0), ...bytes]);
}

function publicKey(value) {
  try { return decodeBase58(value).length === 32; } catch { return false; }
}

function lamports(value) {
  if (typeof value !== "string" || !/^[1-9][0-9]*$/.test(value)) throw new Error("invalid_lamports");
  const amount = BigInt(value);
  if (amount > 18446744073709551615n) throw new Error("invalid_lamports");
  return amount;
}

// Accepts the raw JSON result of getTransaction with encoding=json and
// commitment=finalized. The caller must use a trusted RPC and persist receipts.
export function reconcileTransaction(transaction, request) {
  const reject = (reason) => ({ verified: false, reason });
  if (!publicKey(request?.recipient) || !publicKey(request?.reference) ||
      request.recipient === request.reference) return reject("invalid_request");
  let expected;
  try { expected = lamports(request.lamports); } catch { return reject("invalid_request"); }
  if (request.expiresAt !== undefined &&
      (!Number.isSafeInteger(request.expiresAt) || request.expiresAt < 0)) return reject("invalid_request");
  if (!transaction) return reject("not_found");
  if (!transaction.meta || transaction.meta.err !== null) return reject("transaction_failed");
  if (request.expiresAt !== undefined &&
      (!Number.isSafeInteger(transaction.blockTime) || transaction.blockTime > request.expiresAt)) {
    return reject("expired_or_unknown_time");
  }
  const message = transaction.transaction?.message;
  if (!Array.isArray(message?.accountKeys) || !Array.isArray(message.instructions)) return reject("invalid_message");
  const loaded = transaction.meta.loadedAddresses;
  const keys = [...message.accountKeys, ...(loaded?.writable ?? []), ...(loaded?.readonly ?? [])];
  const matches = [];
  for (const instruction of message.instructions) {
    if (keys[instruction.programIdIndex] !== SYSTEM_PROGRAM || !Array.isArray(instruction.accounts)) continue;
    const accounts = instruction.accounts.map((index) => keys[index]);
    if (accounts[1] !== request.recipient || !accounts.slice(2).includes(request.reference) ||
        accounts[0] === request.recipient || accounts[0] === request.reference) continue;
    let data;
    try { data = decodeBase58(instruction.data); } catch { continue; }
    // SystemProgram::Transfer is a little-endian u32 discriminator 2 followed by u64 lamports.
    if (data.length !== 12 || data[0] !== 2 || data[1] || data[2] || data[3]) continue;
    let amount = 0n;
    for (let index = 11; index >= 4; index--) amount = (amount << 8n) | BigInt(data[index]);
    matches.push(amount);
  }
  if (matches.length !== 1) return reject(matches.length ? "ambiguous_transfer" : "no_matching_transfer");
  if (matches[0] !== expected) return reject("amount_mismatch");
  const recipientIndex = keys.indexOf(request.recipient);
  const before = transaction.meta.preBalances?.[recipientIndex];
  const after = transaction.meta.postBalances?.[recipientIndex];
  if (!Number.isSafeInteger(before) || !Number.isSafeInteger(after) ||
      before < 0 || after < 0 || BigInt(after) - BigInt(before) < expected) {
    return reject("recipient_balance_mismatch");
  }
  const signature = transaction.transaction?.signatures?.[0];
  try { if (decodeBase58(signature).length !== 64) return reject("invalid_signature"); }
  catch { return reject("invalid_signature"); }
  return { verified: true, signature, recipient: request.recipient, reference: request.reference, lamports: expected.toString() };
}

export async function fetchAndReconcile(rpcUrl, signature, request, fetchImpl = fetch) {
  if (decodeBase58(signature).length !== 64) throw new Error("invalid_signature");
  const response = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction",
      params: [signature, { commitment: "finalized", encoding: "json", maxSupportedTransactionVersion: 0 }] }),
  });
  if (!response.ok) throw new Error("rpc_http_error");
  const body = await response.json();
  if (body.error) throw new Error("rpc_error");
  const result = reconcileTransaction(body.result, request);
  if (result.verified && result.signature !== signature) return { verified: false, reason: "signature_mismatch" };
  return result;
}
