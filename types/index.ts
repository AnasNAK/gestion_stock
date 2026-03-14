export interface User {
  id: string
  name: string
  email: string
  phone?: string
  avatar_url?: string
  created_at: Date
  updated_at: Date
}

export interface Product {
  id: string
  name: string
  description?: string | null
  buyPrice: number // Match Prisma schema
  stockQty: number // Match Prisma schema
  min_stock_alert?: number // Match Prisma schema
  category?: string
  barcode?: string
  createdAt: Date // Match Prisma schema
  updatedAt: Date // Match Prisma schema
}

export interface Sale {
  id: string
  clientName?: string // Match Prisma schema
  client_phone?: string
  userId?: string // Match Prisma schema
  date: Date // Match Prisma schema (renamed from sale_date)
  totalBuy: number // Match Prisma schema
  totalSell: number // Match Prisma schema
  profit: number
  notes?: string
  user?: {
    name: string
    email: string
  }
  items?: SaleItem[] // Match Prisma schema (renamed from sale_items)
}

export interface SalePaginationParams {
  page?: number
  perPage?: number
  searchQuery?: string
  dateFrom?: string
  dateTo?: string
}

export interface PaginatedSales {
  sales: Sale[]
  totalCount: number
  totalPages: number
  currentPage: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface SaleItem {
  id: string
  saleId: string // Match Prisma schema
  productId: string // Match Prisma schema
  quantity: number
  unitBuyPrice: number // Match Prisma schema
  unitSellPrice: number // Match Prisma schema
  totalBuy: number // Match Prisma schema
  totalSell: number // Match Prisma schema
  product?: {
    name: string
    description: string | null
  }
}

// Create Sale Input type (for form submission)
export interface CreateSaleInput {
  client_name?: string
  sale_items: {
    product_id: string
    quantity: number
    unit_buy_price: number
    unit_sell_price: number
    total_buy: number
    total_sell: number
  }[]
  total_buy: number
  total_sell: number
  profit: number
}

export interface Invoice {
  id: string
  saleId: string // Match Prisma schema
  invoice_number: string
  pdfUrl?: string // Match Prisma schema
  generatedAt: Date // Match Prisma schema
  sale?: Sale
}

export interface StockMovement {
  id: string
  productId: string // Match Prisma schema
  movementType: "BUY" | "SELL" | "ADJUST" // Match Prisma schema
  quantity: number
  reason?: string
  userId?: string // Match Prisma schema
  createdAt: Date // Match Prisma schema
  product?: Product
  user?: User
}

export interface ActivityLogEntry {
  id: string
  type: "sale" | "stock" | "product" | "user"
  message: string
  details?: string
  user?: string
  created_at: Date
}

export interface DashboardStats {
  totalStockValue: number
  totalRevenue: number
  totalProfit: number
  totalProducts: number
  lowStockProducts: number
  recentSales: Sale[]
  topProducts: Array<{
    product: Product
    totalSold: number
    revenue: number
  }>
}

export interface ChartData {
  name: string
  value: number
  date?: string
}