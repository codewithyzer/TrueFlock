import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface CopyAddressProps {
    address: string;
    label?: string;
    truncate?: boolean;
}

export function CopyAddress({ address, label, truncate = true }: CopyAddressProps) {
    const [copied, setCopied] = useState(false);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(address);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // fallback
            const ta = document.createElement("textarea");
            ta.value = address;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
    }

    const display = truncate && address.length > 16
        ? `${address.slice(0, 6)}...${address.slice(-4)}`
        : address;

    return (
        <span className="copy-address" onClick={handleCopy} title={address}>
            {label && <span className="copy-address-label">{label}</span>}
            <span className="copy-address-value">{display}</span>
            {copied
                ? <Check size={12} className="copy-address-icon copied" />
                : <Copy size={12} className="copy-address-icon" />}
        </span>
    );
}
