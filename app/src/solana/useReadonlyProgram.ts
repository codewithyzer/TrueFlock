import { useMemo } from "react";
import { Program } from "@coral-xyz/anchor";
import type { Idl } from "@coral-xyz/anchor";
import { useConnection } from "@solana/wallet-adapter-react";
import idl from "../idl/trueflock.json";

/**
 * Returns an Anchor Program instance that can read on-chain accounts
 * without requiring a connected wallet (no signing capability).
 */
export function useReadonlyProgram() {
  const { connection } = useConnection();

  return useMemo(() => {
    return new Program(idl as Idl, { connection });
  }, [connection]);
}
