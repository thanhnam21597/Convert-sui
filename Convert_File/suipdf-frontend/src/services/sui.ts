// src/services/sui.ts
import { TransactionBlock } from "@mysten/sui.js";

const SUI_NETWORK = (import.meta.env.VITE_SUI_NETWORK || "testnet") as "testnet" | "devnet" | "mainnet";

const EXPLORER_BASE: Record<"testnet" | "devnet" | "mainnet", string> = {
  testnet: "https://explorer.sui.io",
  devnet: "https://explorer.sui.io",
  mainnet: "https://explorer.sui.io",
};

export function getTxExplorerUrl(txDigest: string): string {
  return `${EXPLORER_BASE[SUI_NETWORK]}/transaction/${txDigest}?network=${SUI_NETWORK}`;
}

/**
 * Store upload metadata on-chain (calls Move function)
 * Expects Move function signature: public fun store_upload(cid: vector<u8>, name: vector<u8>, size: u64, ts: u64)
 * Or adjust arguments based on your actual Move function
 */
export async function storeUploadOnChain(
  provider: any,
  packageId: string,
  module: string,
  func: string,
  metadata: {
    cid?: string;
    filename: string;
    size: number;
    ts: number;
  }
) {
  const tx = new TransactionBlock();
  
  // Encode strings as vector<u8> or pass as string depending on Move expectations
  // Adjust based on your Move function signature
  const cidStr = metadata.cid ?? "";
  const nameStr = metadata.filename;
  
  tx.moveCall({
    target: `${packageId}::${module}::${func}`,
    typeArguments: [],
    arguments: [
      tx.pure(cidStr, "string"), // or tx.pure(Buffer.from(cidStr), "vector<u8>")
      tx.pure(nameStr, "string"),
      tx.pure(metadata.size, "u64"),
      tx.pure(metadata.ts, "u64"),
    ],
  });

  const resp = await provider.signAndExecuteTransactionBlock({ transactionBlock: tx });
  return {
    digest: resp?.digest || resp?.txHash || "",
    status: resp?.status || "unknown",
  };
}

/**
 * Query on-chain upload count for an address (mock/placeholder)
 * In real scenario, query RPC for events or call a view function
 */
export async function getOnChainUploadCount(rpcUrl: string, address: string, packageId: string): Promise<number> {
  // Placeholder: return hardcoded or cached count
  // Real impl: call JSON-RPC queryEvents or call a view function on chain
  // For now, return 0 (user needs to implement based on their indexer/contract design)
  try {
    // Example: could call SUI JSON-RPC queryEvents
    // const events = await fetch(rpcUrl, { method: 'POST', body: ... })
    // Count events emitted by store_upload for address
    return 0; // TODO: implement real query
  } catch (e) {
    console.error("Failed to query on-chain count", e);
    return 0;
  }
}