"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";

export function DeleteRecordButton({ kind, id, name }: { kind: "clients" | "systems"; id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    const impact = kind === "systems"
      ? "O ambiente e seus vínculos de acesso serão removidos; as contas globais do Supabase Auth e o histórico serão preservados."
      : "A exclusão só é permitida sem sistemas vinculados; a conta global do Supabase Auth será preservada.";
    const typed = window.prompt(`${impact}\n\nDigite exatamente “${name}” para confirmar:`);
    if (typed === null) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/${kind}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, confirm_name: typed }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível excluir o registro.");
      router.push(`/admin/${kind}`);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao excluir registro."); }
    finally { setBusy(false); }
  }
  return <div className="flex flex-col items-end gap-1"><Button variant="danger" disabled={busy} onClick={() => void remove()}>{busy ? "Excluindo…" : "Excluir definitivamente"}</Button>{error && <span role="alert" className="max-w-64 text-right text-xs text-danger">{error}</span>}</div>;
}
