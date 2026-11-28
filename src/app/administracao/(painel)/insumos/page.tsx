import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { InsumosTable } from "@/features/administration/insumos/insumos-table";
import { getAdminInsumos } from "@/services/insumos";

export const metadata: Metadata = { title: "Insumos" };

export default async function AdminInsumosPage() {
  const insumos = await getAdminInsumos();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900">
            Insumos
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {insumos.length} insumo(s) cadastrado(s) — matéria-prima e materiais
            usados na fabricação dos produtos personalizados.
          </p>
        </div>
        <Link href="/administracao/insumos/novo" className={buttonVariants()}>
          <Plus className="size-4" /> Novo insumo
        </Link>
      </div>

      <div className="mt-6">
        <InsumosTable insumos={insumos} />
      </div>
    </div>
  );
}
