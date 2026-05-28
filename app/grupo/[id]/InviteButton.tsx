"use client";

import { useState } from "react";

export default function InviteButton({ codigo }: { codigo: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(codigo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="flex items-center gap-2 text-xs font-semibold bg-ct-elevated border border-ct-border rounded-xl px-3 py-2 text-ct-muted hover:text-ct-amber hover:border-ct-amber transition-colors shrink-0"
    >
      {copied ? (
        <span className="text-ct-green">✓ Copiado</span>
      ) : (
        <>
          <span className="font-mono tracking-wider text-ct-text">{codigo}</span>
          <span className="text-ct-amber">Invitar</span>
        </>
      )}
    </button>
  );
}
