import { z } from "zod";

/**
 * Um item de compra agora é sempre um INSUMO (migration 0012), nunca mais
 * um produto. `quantity` é o total de unidades adquiridas — já calculado no
 * cliente como `package_count * units_per_package` quando `is_package`, ou
 * digitado direto quando não. `total_paid` é o valor total pago pela linha;
 * o custo unitário (`unit_price`) é sempre calculado no banco
 * (`total_paid / quantity`), nunca digitado — por isso não é validado aqui.
 */
export const purchaseItemSchema = z
  .object({
    insumo_id: z.string().uuid("Selecione um insumo"),
    insumo_name: z.string().trim().min(1),
    category: z.string().trim().max(80).optional().or(z.literal("")),
    is_package: z.boolean().default(false),
    units_per_package: z.coerce.number().int().positive().nullable(),
    package_count: z.coerce.number().int().positive().nullable(),
    quantity: z.coerce
      .number()
      .int("A quantidade total precisa ser um número inteiro")
      .positive("A quantidade total precisa ser maior que zero"),
    total_paid: z.coerce
      .number()
      .nonnegative("O valor pago não pode ser negativo"),
  })
  .superRefine((data, ctx) => {
    if (data.is_package && (!data.units_per_package || !data.package_count)) {
      ctx.addIssue({
        code: "custom",
        path: ["units_per_package"],
        message: "Informe a quantidade por pacote e quantos pacotes",
      });
    }
  });

export type PurchaseItemValues = z.infer<typeof purchaseItemSchema>;

export const materialPurchaseSchema = z.object({
  category: z.string().trim().min(2, "Informe a categoria da compra").max(80),
  supplier_id: z.string().uuid().nullable(),
  supplier_name: z.string().trim().min(2, "Informe o fornecedor").max(160),
  items: z
    .array(purchaseItemSchema)
    .min(1, "Adicione pelo menos um item à compra"),
});

export type MaterialPurchaseValues = z.infer<typeof materialPurchaseSchema>;

/** Cadastro rápido de insumo, dentro da tela de compras — só os campos
 * essenciais do `insumoFormSchema` (nome, categoria, unidade, pacote). */
export const quickInsumoSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do insumo").max(160),
  category: z.string().trim().max(80).optional().or(z.literal("")),
  unit: z.string().trim().min(1, "Informe a unidade de medida").max(40),
  is_package_default: z.boolean().default(false),
  units_per_package_default: z.coerce.number().int().positive().nullable(),
});

export type QuickInsumoValues = z.infer<typeof quickInsumoSchema>;

export const RECEIPT_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const RECEIPT_MAX_SIZE_BYTES = 8 * 1024 * 1024;
