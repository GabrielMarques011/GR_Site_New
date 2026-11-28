import type {
  CategoryRow,
  CustomerBenefitRow,
  CustomerBenefitStatus,
  CustomerRow,
  CustomerWithBirthdayRow,
  InsumoRow,
  MaterialPurchaseItemInput,
  MaterialPurchaseItemRow,
  MaterialPurchaseRow,
  MaterialPurchaseStatus,
  OrderChargeLogRow,
  OrderChargeLogStatus,
  OrderItemSnapshot,
  OrderPaymentStatus,
  OrderRow,
  OrderStatus,
  ProductImageRow,
  ProductKind,
  ProductOptionRow,
  ProductRow,
  SeasonalCampaignRow,
  StockMovementRow,
  StockMovementType,
  StoreSettingsRow,
  SupplierRow,
  WhatsAppMessageLogRow,
  WhatsAppMessageLogStatus,
  WhatsAppMessageTemplateRow,
  WhatsAppMessageTemplateType,
  WhatsAppMessageType,
} from "./database";

export type {
  StoreSettingsRow,
  OrderItemSnapshot,
  OrderStatus,
  OrderPaymentStatus,
  OrderChargeLogStatus,
  CustomerBenefitStatus,
  MaterialPurchaseStatus,
  MaterialPurchaseItemInput,
  ProductKind,
  StockMovementType,
  WhatsAppMessageType,
  WhatsAppMessageTemplateType,
  WhatsAppMessageLogStatus,
};

export type Order = OrderRow;
export type OrderChargeLog = OrderChargeLogRow;

export type Supplier = SupplierRow;
export type MaterialPurchase = MaterialPurchaseRow;
export type MaterialPurchaseItem = MaterialPurchaseItemRow;
export type StockMovement = StockMovementRow;
export type Insumo = InsumoRow;

export interface MaterialPurchaseWithItems extends MaterialPurchase {
  items: MaterialPurchaseItem[];
}

/** Uma compra, enriquecida com os dados calculados de variação de preço em
 * relação à compra anterior do mesmo insumo — usado na tela de histórico do
 * insumo (`/administracao/insumos/[id]`). */
export interface InsumoPurchaseHistoryEntry {
  purchaseId: string;
  itemId: string;
  createdAt: string;
  supplierName: string;
  status: MaterialPurchaseStatus;
  isPackage: boolean;
  unitsPerPackage: number | null;
  packageCount: number | null;
  quantity: number;
  totalPaid: number;
  unitCost: number;
  /** `null` quando não há compra anterior (ativa) do mesmo insumo para comparar. */
  previousUnitCost: number | null;
  priceDiff: number | null;
  priceChangePercent: number | null;
}

export type Category = CategoryRow;
export type ProductImage = ProductImageRow;
export type ProductOption = ProductOptionRow;
export type SeasonalCampaign = SeasonalCampaignRow;
export type Customer = CustomerRow;
export type CustomerWithBirthday = CustomerWithBirthdayRow;
export type CustomerBenefit = CustomerBenefitRow;
export type WhatsAppMessageTemplate = WhatsAppMessageTemplateRow;
export type WhatsAppMessageLog = WhatsAppMessageLogRow;

export interface Product extends ProductRow {
  category: Pick<CategoryRow, "id" | "name" | "slug"> | null;
  images: ProductImage[];
  options: ProductOption[];
}

/** Subconjunto público e seguro de store_settings (sem campos administrativos). */
export type PublicStoreSettings = Pick<
  StoreSettingsRow,
  | "store_name"
  | "slogan"
  | "about_text"
  | "whatsapp"
  | "instagram_url"
  | "address"
  | "maps_url"
  | "logo_url"
>;

export interface ProductPricing {
  basePrice: number;
  finalPrice: number;
  isPromotionActive: boolean;
}

export interface CartItem {
  productId: string;
  /** 'personalizado' ou 'loja' — nunca decidido pelo cliente: vem sempre do
   * produto buscado no servidor (página do produto ao adicionar,
   * `revalidateCart` ao fechar o pedido). Usado só para identificação no
   * histórico/baixa de estoque — a matemática do carrinho não depende disso. */
  kind: ProductKind;
  /** Opção de compra (subproduto/kit) selecionada — `null` para compra
   * avulsa normal, por unidade. */
  optionId: string | null;
  /** Nome já combinado para exibição/pedido (ex: "Lacinho — Kit 20
   * lacinhos") — ver `buildCartItemName` em `features/cart`. */
  name: string;
  slug: string;
  /** Preço da LINHA (por unidade avulsa, ou preço total de 1 pacote da
   * opção — nunca multiplicado pela quantidade física do pacote). */
  unitPrice: number;
  /** Quantas vezes esta linha foi adicionada — unidades avulsas, ou
   * número de PACOTES quando há opção selecionada (nunca a quantidade
   * física dentro do pacote). */
  quantity: number;
  /** Quantas unidades físicas cada `quantity` representa — 1 para compra
   * avulsa, ou a quantidade fixa da opção (ex: 20 em "Kit 20 lacinhos"). */
  packageSize: number;
  imageUrl: string | null;
  note?: string;
}

export type ProductSortOption =
  "relevance" | "price_asc" | "price_desc" | "name_asc";

export interface ProductFilters {
  search?: string;
  categorySlug?: string;
  campaignSlug?: string;
  sort?: ProductSortOption;
  featuredOnly?: boolean;
  promotionsOnly?: boolean;
  page?: number;
  pageSize?: number;
  /** 'personalizado' (padrão) ou 'loja' — segmenta qual catálogo a consulta
   * enxerga. Sempre explícito em todo call site, nunca implícito. */
  kind?: ProductKind;
}
