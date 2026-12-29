"use client";
import { useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, StatusBadge } from "./primitives";
const labels: Record<string, string> = {
  active: "Ativo",
  inactive: "Inativo",
  suspended: "Suspenso",
  implementing: "Em implantação",
  archived: "Arquivado",
};
export function Status({ value }: { value: string }) {
  return (
    <StatusBadge
      tone={
        value === "active"
          ? "success"
          : value === "suspended"
            ? "danger"
            : value === "implementing"
              ? "warning"
              : "neutral"
      }
    >
      {labels[value] ?? value}
    </StatusBadge>
  );
}
export function useTable<T extends object>(rows: T[], search = true) {
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [index, setIndex] = useState(0);
  const value = (row: T) =>
    "status" in row
      ? String(row.status)
      : "action" in row
        ? String(row.action)
        : "";
  const options = Array.from(new Set(rows.map(value).filter(Boolean)));
  const filtered = rows.filter(
    (row) =>
      (!status || value(row) === status) &&
      (!term ||
        Object.entries(row).some(
          ([k, v]) =>
            !k.includes("id") &&
            typeof v === "string" &&
            v.toLowerCase().includes(term.toLowerCase()),
        )),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const page = Math.min(pages - 1, index);
  const controls = (
    <div className="flex flex-wrap items-center gap-2 py-3 text-xs">
      {search && (
        <input
          aria-label="Pesquisar na tabela"
          placeholder="Pesquisar na tabela"
          type="search"
          className="min-w-0 flex-1"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setIndex(0);
          }}
        />
      )}
      {(options.length > 0 || status) && (
        <select
          aria-label="Filtrar registros"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setIndex(0);
          }}
        >
          <option value="">Todos</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {labels[o] ?? o}
            </option>
          ))}
        </select>
      )}
      <span className="ml-auto" aria-live="polite">
        {filtered.length} registros · {page + 1}/{pages}
      </span>
      <Button
        variant="icon"
        disabled={!page}
        aria-label="Anterior"
        onClick={() => setIndex(page - 1)}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="icon"
        disabled={page + 1 >= pages}
        aria-label="Próxima"
        onClick={() => setIndex(page + 1)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
  return { visible: filtered.slice(page * 10, page * 10 + 10), controls };
}
export function ConfirmDelete({ onConfirm }: { onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="text-danger" onClick={() => ref.current?.showModal()}>
        Excluir
      </button>
      <dialog className="modal" ref={ref} aria-label="Excluir usuário">
        <h2>Excluir este usuário?</h2>
        <p className="my-4 whitespace-normal">Esta ação é permanente.</p>
        <form method="dialog" className="flex gap-3">
          <Button variant="secondary">Cancelar</Button>
          <Button variant="danger" onClick={onConfirm}>
            Excluir definitivamente
          </Button>
        </form>
      </dialog>
    </>
  );
}
