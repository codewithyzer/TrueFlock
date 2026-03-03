import { PublicKey } from "@solana/web3.js";
import { PROGRAM_ID } from "./config";

export function authorityPda() {
  return PublicKey.findProgramAddressSync([Buffer.from("authority")], PROGRAM_ID)[0];
}

export function participantPda(wallet: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from("participant"), wallet.toBuffer()], PROGRAM_ID)[0];
}