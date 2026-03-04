import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { PROGRAM_ID } from "./config";

export function participantPda(wallet: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from("participant"), wallet.toBuffer()], PROGRAM_ID)[0];
}

export function authorityPda() {
  return PublicKey.findProgramAddressSync([Buffer.from("authority")], PROGRAM_ID)[0];
}

export function ingredientPda(supplierParticipantPda: PublicKey, ingredientId: BN) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("ingredient"), supplierParticipantPda.toBuffer(), ingredientId.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID
  )[0];
}