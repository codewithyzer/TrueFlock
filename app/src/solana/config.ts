import { clusterApiUrl, PublicKey } from "@solana/web3.js";

export const CLUSTER = "devnet";
export const RPC_ENDPOINT = clusterApiUrl(CLUSTER);

// ✅ must be PublicKey, not string
export const PROGRAM_ID = new PublicKey("4UaaemazTdreX4RUodXGcYwJMAHbu7xHv8d65YQ89QC6");