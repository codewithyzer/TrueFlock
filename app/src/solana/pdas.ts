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

export function profilePda(participantKey: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("participant_profile"), participantKey.toBuffer()],
    PROGRAM_ID
  )[0];
}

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

export function certificatePda(batchKey: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("certificate"), batchKey.toBuffer()],
    PROGRAM_ID
  )[0];
}

export function distributionPda(batchKey: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("distribution"), batchKey.toBuffer()],
    PROGRAM_ID
  )[0];
}

export function batchFlagPda(batchKey: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("batch_flag"), batchKey.toBuffer()],
    PROGRAM_ID
  )[0];
}