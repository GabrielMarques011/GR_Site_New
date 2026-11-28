import { z } from "zod";

function blankToNull(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  return value;
}

export const insumoFormSchema = z
  .object({
    name: z.string().trim().min(2, "Informe o nome do insumo").max(160),
    category: z.string().trim().max(80).optional().or(z.literal("")),
    unit: z.string().trim().min(1, "Informe a unidade de medida").max(40),
    is_package_default: z.boolean().default(false),
    units_per_package_default: z.preprocess(
      blankToNull,
      z.coerce.number().int().positive().nullable(),
    ),
    description: z.string().trim().max(2000).optional().or(z.literal("")),
    active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.is_package_default && !data.units_per_package_default) {
      ctx.addIssue({
        code: "custom",
        path: ["units_per_package_default"],
        message: "Informe quantas unidades vêm no pacote",
      });
    }
  });

export type InsumoFormValues = z.infer<typeof insumoFormSchema>;
