import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import type { InsumoPurchaseHistoryEntry } from "@/types/domain";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

/** Mostra até 6 casas decimais quando o valor arredondado para 2 casas
 * perderia precisão visível (ex: R$0,2998/folha) — em outros casos mostra
 * o formato normal de moeda. */
function formatUnitCost(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded - value) < 0.001) {
    return formatCurrency(value);
  }
  return `R$ ${value.toFixed(4)}`;
}

export function InsumoPurchaseHistory({
  entries,
}: {
  entries: InsumoPurchaseHistoryEntry[];
}) {
  if (entries.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-ink-500">
        Nenhum histórico de compra para este insumo ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-500">
          <tr>
            <th className="px-4 py-3">Data</th>
            <th className="px-4 py-3">Fornecedor</th>
            <th className="px-4 py-3">Quantidade</th>
            <th className="px-4 py-3">Valor total</th>
            <th className="px-4 py-3">Custo unitário</th>
            <th className="px-4 py-3">Variação</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.itemId}
              className="border-b border-ink-100 last:border-b-0"
            >
              <td className="px-4 py-3 text-ink-700">
                <Link
                  href={`/administracao/compras/${entry.purchaseId}`}
                  className="hover:text-lilac-700 hover:underline"
                >
                  {dateFormatter.format(new Date(entry.createdAt))}
                </Link>
                {entry.status === "cancelada" && (
                  <Badge variant="danger" className="ml-2">
                    Cancelada
                  </Badge>
                )}
              </td>
              <td className="px-4 py-3 text-ink-700">{entry.supplierName}</td>
              <td className="px-4 py-3 text-ink-700">
                {entry.isPackage
                  ? `${entry.packageCount} pacote(s) × ${entry.unitsPerPackage} = ${entry.quantity} un.`
                  : `${entry.quantity} un.`}
              </td>
              <td className="px-4 py-3 text-ink-700">
                {formatCurrency(entry.totalPaid)}
              </td>
              <td className="px-4 py-3 font-medium text-ink-900">
                {formatUnitCost(entry.unitCost)}
              </td>
              <td className="px-4 py-3">
                {entry.priceChangePercent == null ? (
                  <span className="text-ink-400">—</span>
                ) : (
                  <Badge
                    variant={
                      entry.priceChangePercent > 0 ? "danger" : "success"
                    }
                  >
                    {entry.priceChangePercent > 0 ? (
                      <ArrowUp className="mr-1 inline size-3" />
                    ) : (
                      <ArrowDown className="mr-1 inline size-3" />
                    )}
                    {Math.abs(entry.priceChangePercent).toFixed(1)}%
                  </Badge>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
