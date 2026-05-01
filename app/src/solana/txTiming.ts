import { Connection } from "@solana/web3.js";

export interface TxTimingResult {
    tx: string;
    durationMs: number;
    slot?: number;
}

/**
 * Run an Anchor method builder's .rpc() call and measure how long it
 * takes until the network confirms it at the given commitment level.
 *
 * Usage:
 *   const { tx, durationMs } = await timeRpc(
 *     program.methods.verifyIngredient(approved).accounts({ ... })
 *   );
 */
export async function timeRpc(
    methodBuilder: { rpc: (opts?: any) => Promise<string> },
    commitment: "processed" | "confirmed" | "finalized" = "confirmed",
    connection?: Connection
): Promise<TxTimingResult> {
    const start = performance.now();
    const tx = await methodBuilder.rpc({ commitment });
    const durationMs = Math.round(performance.now() - start);

    let slot: number | undefined;
    if (connection) {
        try {
            const status = await connection.getSignatureStatus(tx);
            slot = status.value?.slot;
        } catch {
            // ignore — slot is optional
        }
    }

    return { tx, durationMs, slot };
}

/**
 * Format a duration in milliseconds into a short human string.
 *   325   -> "325ms"
 *   1450  -> "1.45s"
 *   12400 -> "12.4s"
 */
export function formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const secs = ms / 1000;
    if (secs < 10) return `${secs.toFixed(2)}s`;
    return `${secs.toFixed(1)}s`;
}

/**
 * Build a short toast message describing how fast the tx confirmed.
 */
export function formatTxTiming(result: TxTimingResult): string {
    return `Confirmed in ${formatDuration(result.durationMs)} • ${result.tx.slice(0, 16)}…`;
}
