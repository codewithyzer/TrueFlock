import BN from "bn.js";
import { PublicKey } from "@solana/web3.js";
import idl from "../idl/trueflock.json";

const PROGRAM_ID = new PublicKey(idl.address);

/* existing PDAs */
export function participantPda(wallet: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("participant"), wallet.toBuffer()],
    PROGRAM_ID
  )[0];
}

export function authorityPda() {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("authority")],
    PROGRAM_ID
  )[0];
}

export function ingredientPda(supplier: PublicKey, ingredientId: BN) {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("ingredient"),
      supplier.toBuffer(),
      ingredientId.toArrayLike(Buffer, "le", 8),
    ],
    PROGRAM_ID
  )[0];
}

/* ADD THIS FUNCTION */

export function batchPda(manufacturer: PublicKey, batchId: BN) {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("batch"),
      manufacturer.toBuffer(),
      batchId.toArrayLike(Buffer, "le", 8),
    ],
    PROGRAM_ID
  )[0];
}