import { clusterApiUrl, PublicKey } from "@solana/web3.js";

export const CLUSTER = "devnet";
export const RPC_ENDPOINT = clusterApiUrl(CLUSTER);

// ✅ must be PublicKey, not string
export const PROGRAM_ID = new PublicKey("AKrMMd8CeYaxgPXQ6zLW5ufAkkr2Hgp1YscsARB7kQhU");