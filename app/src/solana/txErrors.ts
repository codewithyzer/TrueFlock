/**
 * Maps raw Solana / Anchor / wallet errors into friendly user-facing toasts.
 *
 * Returns a `{ title, message, kind }` object so callers can pick the right
 * toast type ("error" vs "info") and skip the giant stack-trace noise.
 */

export type FriendlyErrorKind = "error" | "info";

export interface FriendlyError {
    title: string;
    message: string;
    kind: FriendlyErrorKind;
    /** true when the transaction actually succeeded — UI should refresh state */
    alreadyProcessed?: boolean;
    /** true when confirmation timed out but the tx may still land */
    timedOut?: boolean;
}

/**
 * Extract a human-friendly toast from any thrown error.
 *
 * @param err       The caught error (typically `any` from a try/catch).
 * @param action    Short verb describing what the user was doing,
 *                  e.g. "Verification", "Batch creation", "Distribution".
 */
export function parseTxError(err: unknown, action: string = "Transaction"): FriendlyError {
    const raw =
        (err as any)?.message ??
        (typeof err === "string" ? err : "") ??
        "";

    const msg = String(raw);
    const lower = msg.toLowerCase();

    // --- Transaction already processed (duplicate submission) ---------------
    if (
        lower.includes("already been processed") ||
        lower.includes("transaction is already processed") ||
        lower.includes("duplicatesignature")
    ) {
        return {
            title: "Already submitted",
            message:
                "This transaction was already processed on-chain. Refreshing the view — no action needed.",
            kind: "info",
            alreadyProcessed: true,
        };
    }

    // --- Insufficient SOL / lamports for fees or rent -----------------------
    if (
        lower.includes("insufficient funds") ||
        lower.includes("insufficient lamports") ||
        lower.includes("attempt to debit an account") ||
        lower.includes("0x1") && lower.includes("system program") ||
        lower.includes("custom program error: 0x1") ||
        lower.includes("not enough sol")
    ) {
        return {
            title: "Not enough SOL",
            message:
                "Your wallet doesn't have enough SOL to pay the network fee and rent. Please fund it and try again.",
            kind: "error",
        };
    }

    // --- User rejected / cancelled in wallet --------------------------------
    if (
        lower.includes("user rejected") ||
        lower.includes("user denied") ||
        lower.includes("transaction was rejected")
    ) {
        return {
            title: "Cancelled",
            message: "You cancelled the transaction in your wallet.",
            kind: "info",
        };
    }

    // --- Confirmation timeout ------------------------------------------------
    if (
        lower.includes("transaction was not confirmed") ||
        lower.includes("block height exceeded") ||
        lower.includes("blockhash not found")
    ) {
        return {
            title: "Transaction sent",
            message:
                "Confirmation timed out but the transaction may still land. Refreshing the view…",
            kind: "info",
            timedOut: true,
        };
    }

    // --- Wallet not connected / not ready -----------------------------------
    if (
        lower.includes("wallet not connected") ||
        lower.includes("wallet/program not ready")
    ) {
        return {
            title: "Wallet not ready",
            message: "Connect your wallet and try again.",
            kind: "error",
        };
    }

    // --- Anchor constraint errors (program-level validation) ----------------
    // Message format: "Error Code: XyzName. Error Number: 6002. Error Message: ..."
    const anchorMatch = msg.match(/Error Message:\s*([^.]+)/);
    if (anchorMatch) {
        return {
            title: `${action} failed`,
            message: anchorMatch[1].trim(),
            kind: "error",
        };
    }

    // --- Generic simulation failure (but real reason unclear) ---------------
    if (lower.includes("simulation failed")) {
        return {
            title: `${action} failed`,
            message:
                "The network rejected the transaction. Please check your wallet balance and try again.",
            kind: "error",
        };
    }

    // --- Fallback: first line of the raw message ----------------------------
    const firstLine = msg.split("\n")[0]?.trim() || "Unknown error";
    return {
        title: `${action} failed`,
        message: firstLine.length > 140 ? firstLine.slice(0, 140) + "…" : firstLine,
        kind: "error",
    };
}
