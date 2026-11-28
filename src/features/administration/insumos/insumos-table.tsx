"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Pencil, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { Insumo } from "@/types/domain";

import { toggleInsumoActiveAction } from "./actions";

export function InsumosTable({ insumos }: { insumos: Insumo[] }) {
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return insumos;
    return insumos.filter(
      (insumo) =>
        insumo.name.toLowerCase().includes(term) ||
        (insumo.category ?? "").toLowerCase().includes(term),
    );
  }, [insumos, search]);

  function handleToggle(id: string, active: boolean) {
    startTransition(() => toggleInsumoActiveAction(id, active));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-500" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nome ou categoria..."
          className="pl-9"
          aria-label="Buscar insumos"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-ink-500">
          Nenhum insumo cadastrado ainda.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-500">
              <tr>
                <th className="px-4 py-3">Insumo</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Unidade</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((insumo) => (
                <tr
                  key={insumo.id}
                  className="border-b border-ink-100 last:border-b-0"
                >
                  <td className="px-4 py-3 font-medium text-ink-900">
                    {insumo.name}
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {insumo.category || "—"}
                  </td>
                  <td className="px-4 py-3 text-ink-700">{insumo.unit}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleToggle(insumo.id, !insumo.active)}
                      className="focus-ring"
                    >
                      <Badge variant={insumo.active ? "success" : "neutral"}>
                        {insumo.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <Link
                        href={`/administracao/insumos/${insumo.id}`}
                        className="focus-ring flex size-8 items-center justify-center rounded-lg text-ink-700 hover:bg-ink-50"
                        aria-label="Editar insumo"
                      >
                        <Pencil className="size-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
