"use server"

import { auth } from "@/auth"
import { PaginatedSales, Sale, SalePaginationParams, CreateSaleInput } from "@/types"
import { PrismaClient } from "@prisma/client"
import { revalidatePath } from "next/cache"

const prisma = new PrismaClient()

// Helper function to convert Prisma data to TypeScript types
const mapSaleData = (sale: any): Sale => ({
    id: sale.id,
    clientName: sale.clientName || undefined, // Convert null to undefined
    userId: sale.userId || undefined, // Convert null to undefined
    date: sale.date,
    totalBuy: Number(sale.totalBuy),
    totalSell: Number(sale.totalSell),
    profit: Number(sale.profit),
    user: sale.user ? {
        name: sale.user.name,
        email: sale.user.email
    } : undefined,
    items: sale.items?.map((item: any) => ({
        id: item.id,
        saleId: item.saleId,
        productId: item.productId,
        quantity: item.quantity,
        unitBuyPrice: Number(item.unitBuyPrice),
        unitSellPrice: Number(item.unitSellPrice),
        totalBuy: Number(item.totalBuy),
        totalSell: Number(item.totalSell),
        product: item.product ? {
            name: item.product.name,
            description: item.product.description
        } : undefined,
    })) || [],
})

// CREATE Sale - Fixed to use correct input type
export const createSale = async (
    saleData: CreateSaleInput,
    shouldPrint: boolean = false
): Promise<{ success: boolean; error?: string; saleId?: string; invoiceUrl?: string }> => {
    try {
        const session = await auth()
        if (!session) {
            return { success: false, error: "Non authentifié" }
        }

        // Validate sale data
        if (!saleData.sale_items || saleData.sale_items.length === 0) {
            return { success: false, error: "La vente doit contenir au moins un produit" }
        }

        // Check stock availability for all products
        for (const item of saleData.sale_items) {
            const product = await prisma.product.findUnique({
                where: { id: item.product_id },
            })

            if (!product) {
                return { success: false, error: `Produit introuvable` }
            }

            if (product.stockQty < item.quantity) {
                return {
                    success: false,
                    error: `Stock insuffisant pour ${product.name}. Disponible: ${product.stockQty}, Demandé: ${item.quantity}`
                }
            }
        }

        // Create sale with transaction to ensure data consistency
        const result = await prisma.$transaction(async (prisma) => {
            // Create the sale
            const sale = await prisma.sale.create({
                data: {
                    clientName: saleData.client_name,
                    userId: session.user?.id || null,
                    totalBuy: saleData.total_buy,
                    totalSell: saleData.total_sell,
                    profit: saleData.profit,
                },
            })

            // Create sale items and update stock
            for (const itemData of saleData.sale_items) {
                // Create sale item
                await prisma.saleItem.create({
                    data: {
                        saleId: sale.id,
                        productId: itemData.product_id,
                        quantity: itemData.quantity,
                        unitBuyPrice: itemData.unit_buy_price,
                        unitSellPrice: itemData.unit_sell_price, // Fixed: was using unit_buy_price
                        totalBuy: itemData.total_buy,
                        totalSell: itemData.total_sell,
                    },
                })

                // Update product stock
                await prisma.product.update({
                    where: { id: itemData.product_id },
                    data: {
                        stockQty: {
                            decrement: itemData.quantity,
                        },
                        updatedAt: new Date(),
                    },
                })

                // Create stock movement record
                await prisma.stockMovement.create({
                    data: {
                        productId: itemData.product_id,
                        movementType: "SELL",
                        quantity: -itemData.quantity, // Negative for sale
                        userId: session.user?.id || null,
                    },
                })
            }

            return sale
        })

        let invoiceUrl: string | undefined

        // Generate invoice if requested
        if (shouldPrint) {
            try {
                const invoiceResult = await generateInvoice(result.id)
                if (invoiceResult.success) {
                    invoiceUrl = invoiceResult.pdfUrl
                }
            } catch (error) {
                console.error("Invoice generation error:", error)
                // Don't fail the sale if invoice generation fails
            }
        }

        revalidatePath("/ventes")
        revalidatePath("/produits")
        revalidatePath("/dashboard")

        return {
            success: true,
            saleId: result.id,
            invoiceUrl
        }

    } catch (error) {
        console.error("Create sale error:", error)
        return { success: false, error: "Erreur lors de la création de la vente" }
    }
}

// Add this updated updateSale function to your sale-actions.ts file

export const updateSale = async (
    id: string,
    updateData: { 
        clientName?: string | null
        saleItems?: Array<{
            product_id: string
            quantity: number
            unit_buy_price: number
            unit_sell_price: number
        }>
        total_buy?: number
        total_sell?: number
        profit?: number
    }
): Promise<{ success: boolean; error?: string }> => {
    try {
        const session = await auth()
        if (!session) {
            return { success: false, error: "Non authentifié" }
        }

        // Get the existing sale with all its items
        const existingSale = await prisma.sale.findUnique({
            where: { id },
            include: {
                items: true
            }
        })

        if (!existingSale) {
            return { success: false, error: "Vente introuvable" }
        }

        // If we're updating sale items, we need to handle stock adjustments
        if (updateData.saleItems) {
            // Validate that all products exist and have sufficient stock
            const stockValidation = await validateStockForUpdate(existingSale.items, updateData.saleItems)
            if (!stockValidation.isValid) {
                return { success: false, error: stockValidation.error }
            }

            // Perform the update in a transaction
            await prisma.$transaction(async (prisma) => {
                // Step 1: Restore stock for all existing items
                for (const existingItem of existingSale.items) {
                    await prisma.product.update({
                        where: { id: existingItem.productId },
                        data: {
                            stockQty: {
                                increment: existingItem.quantity
                            },
                            updatedAt: new Date()
                        }
                    })

                    // Create stock movement record for restoration
                    await prisma.stockMovement.create({
                        data: {
                            productId: existingItem.productId,
                            movementType: "ADJUST",
                            quantity: existingItem.quantity, // Positive for restoration
                            userId: session.user?.id || null,
                        },
                    })
                }

                // Step 2: Delete all existing sale items
                await prisma.saleItem.deleteMany({
                    where: { saleId: id }
                });

                // Step 3: Create new sale items and adjust stock
                for (const newItem of updateData.saleItems) {
                    // Create new sale item
                    await prisma.saleItem.create({
                        data: {
                            saleId: id,
                            productId: newItem.product_id,
                            quantity: newItem.quantity,
                            unitBuyPrice: newItem.unit_buy_price,
                            unitSellPrice: newItem.unit_sell_price,
                            totalBuy: newItem.unit_buy_price * newItem.quantity,
                            totalSell: newItem.unit_sell_price * newItem.quantity,
                        },
                    })

                    // Adjust stock for new quantity
                    await prisma.product.update({
                        where: { id: newItem.product_id },
                        data: {
                            stockQty: {
                                decrement: newItem.quantity
                            },
                            updatedAt: new Date()
                        }
                    })

                    // Create stock movement record for new sale
                    await prisma.stockMovement.create({
                        data: {
                            productId: newItem.product_id,
                            movementType: "SELL",
                            quantity: -newItem.quantity, // Negative for sale
                            userId: session.user?.id || null,
                        },
                    })
                }

                // Step 4: Update the sale totals
                await prisma.sale.update({
                    where: { id },
                    data: {
                        clientName: updateData.clientName,
                        totalBuy: updateData.total_buy,
                        totalSell: updateData.total_sell,
                        profit: updateData.profit
                    }
                })
            })
        } else {
            // Simple update (only client name)
            await prisma.sale.update({
                where: { id },
                data: {
                    clientName: updateData.clientName
                },
            })
        }

        revalidatePath("/ventes")
        revalidatePath("/produits")
        revalidatePath("/dashboard")
        
        return { success: true }
    } catch (error) {
        console.error("Update sale error:", error)
        return { success: false, error: "Erreur lors de la modification de la vente" }
    }
}

// Helper function to validate stock availability for update
const validateStockForUpdate = async (
    existingItems: any[],
    newItems: Array<{
        product_id: string
        quantity: number
        unit_buy_price: number
        unit_sell_price: number
    }>
): Promise<{ isValid: boolean; error?: string }> => {
    try {
        // Get current stock for all products involved
        const allProductIds = [
            ...existingItems.map(item => item.productId),
            ...newItems.map(item => item.product_id)
        ]
        const uniqueProductIds = [...new Set(allProductIds)]

        const products = await prisma.product.findMany({
            where: { id: { in: uniqueProductIds } }
        })

        const productStockMap = new Map(
            products.map(p => [p.id, p.stockQty])
        )

        // Check each new item
        for (const newItem of newItems) {
            const product = products.find(p => p.id === newItem.product_id)
            if (!product) {
                return { isValid: false, error: `Produit introuvable` }
            }

            // Calculate available stock after restoration
            const existingItem = existingItems.find(item => item.productId === newItem.product_id)
            const restoredQuantity = existingItem ? existingItem.quantity : 0
            const availableStock = product.stockQty + restoredQuantity

            if (availableStock < newItem.quantity) {
                return {
                    isValid: false,
                    error: `Stock insuffisant pour ${product.name}. Disponible: ${availableStock}, Demandé: ${newItem.quantity}`
                }
            }
        }

        return { isValid: true }
    } catch (error) {
        console.error("Stock validation error:", error)
        return { isValid: false, error: "Erreur lors de la validation du stock" }
    }
}

// GET Sales with pagination - Fixed return type
export const getSalesPaginated = async ({
    page = 1,
    perPage = 10,
    searchQuery,
    dateFrom,
    dateTo
}: SalePaginationParams = {}): Promise<PaginatedSales> => {
    try {
        const skip = (page - 1) * perPage

        // Build where clause
        const where: any = {}

        // Search functionality (client name or sale ID)
        if (searchQuery && searchQuery.trim()) {
            where.OR = [
                { clientName: { contains: searchQuery.trim(), mode: 'insensitive' } },
                { id: { contains: searchQuery.trim(), mode: 'insensitive' } },
            ]
        }

        // Date range filter
        if (dateFrom || dateTo) {
            where.date = {}
            if (dateFrom) {
                where.date.gte = new Date(dateFrom)
            }
            if (dateTo) {
                where.date.lte = new Date(dateTo + 'T23:59:59.999Z') // End of day
            }
        }

        // Get total count for pagination
        const totalCount = await prisma.sale.count({ where })

        // Get sales with related data
        const sales = await prisma.sale.findMany({
            where,
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
            },
            orderBy: { date: 'desc' },
            skip,
            take: perPage,
        })

        const totalPages = Math.ceil(totalCount / perPage)

        return {
            sales: sales.map(mapSaleData), // Use helper function
            totalCount,
            totalPages,
            currentPage: page,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        }
    } catch (error) {
        console.error("Get paginated sales error:", error)
        return {
            sales: [],
            totalCount: 0,
            totalPages: 0,
            currentPage: 1,
            hasNextPage: false,
            hasPrevPage: false,
        }
    }
}

// GET Sale by ID - Fixed return type
export const getSaleById = async (id: string): Promise<Sale | null> => {
    try {
        const sale = await prisma.sale.findUnique({
            where: { id },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
            },
        })

        if (!sale) return null

        return mapSaleData(sale) // Use helper function
    } catch (error) {
        console.error("Get sale by ID error:", error)
        return null
    }
}

// DELETE Sale - No changes needed
export const deleteSale = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
        const session = await auth()
        if (!session) {
            return { success: false, error: "Non authentifié" }
        }

        // Get sale with items to restore stock
        const sale = await prisma.sale.findUnique({
            where: { id },
            include: { items: true },
        })

        if (!sale) {
            return { success: false, error: "Vente introuvable" }
        }

        // Delete sale and restore stock in transaction
        await prisma.$transaction(async (prisma) => {
            // Restore stock for each item
            for (const item of sale.items) {
                await prisma.product.update({
                    where: { id: item.productId },
                    data: {
                        stockQty: {
                            increment: item.quantity,
                        },
                        updatedAt: new Date(),
                    },
                })

                // Create stock movement record for restoration
                await prisma.stockMovement.create({
                    data: {
                        productId: item.productId,
                        movementType: "ADJUST",
                        quantity: item.quantity, // Positive for restoration
                        userId: session.user?.id || null,
                    },
                })
            }

            // Delete the sale (cascade will delete items and invoices)
            await prisma.sale.delete({
                where: { id },
            })
        })

        revalidatePath("/ventes")
        revalidatePath("/produits")
        revalidatePath("/dashboard")

        return { success: true }
    } catch (error) {
        console.error("Delete sale error:", error)
        return { success: false, error: "Erreur lors de la suppression de la vente" }
    }
}

// GET Sales statistics - No changes needed
export const getSalesStats = async (filters?: {
    dateFrom?: string
    dateTo?: string
}) => {
    try {
        let where: any = {}

        // Date range filter
        if (filters?.dateFrom || filters?.dateTo) {
            where.date = {}
            if (filters.dateFrom) {
                where.date.gte = new Date(filters.dateFrom)
            }
            if (filters.dateTo) {
                where.date.lte = new Date(filters.dateTo + 'T23:59:59.999Z')
            }
        }

        const totalSales = await prisma.sale.count({ where })

        const aggregations = await prisma.sale.aggregate({
            where,
            _sum: {
                totalBuy: true,
                totalSell: true,
                profit: true,
            },
            _avg: {
                profit: true,
            },
        })

        return {
            totalSales,
            totalRevenue: Number(aggregations._sum.totalSell || 0),
            totalCost: Number(aggregations._sum.totalBuy || 0),
            totalProfit: Number(aggregations._sum.profit || 0),
            averageProfit: Number(aggregations._avg.profit || 0),
        }
    } catch (error) {
        console.error("Get sales stats error:", error)
        return {
            totalSales: 0,
            totalRevenue: 0,
            totalCost: 0,
            totalProfit: 0,
            averageProfit: 0,
        }
    }
}

// Generate Invoice - Fixed pdfUrl field name
export const generateInvoice = async (
    saleId: string
): Promise<{ success: boolean; error?: string; pdfUrl?: string }> => {
    try {
        const session = await auth()
        if (!session) {
            return { success: false, error: "Non authentifié" }
        }

        // Get sale data
        const sale = await getSaleById(saleId)
        if (!sale) {
            return { success: false, error: "Vente introuvable" }
        }

        // TODO: Implement PDF generation logic here
        const pdfUrl = `/invoices/${saleId}.pdf` // Placeholder URL

        // Create invoice record
        await prisma.invoice.create({
            data: {
                saleId,
                pdfUrl, // Match Prisma schema field name
            },
        })

        return { success: true, pdfUrl }
    } catch (error) {
        console.error("Generate invoice error:", error)
        return { success: false, error: "Erreur lors de la génération de la facture" }
    }
}

// Export sales functionality - Fixed to match types
export const exportSales = async (filters?: {
    dateFrom?: string
    dateTo?: string
    searchQuery?: string
}): Promise<{ success: boolean; data?: Sale[]; error?: string }> => {
    try {
        const session = await auth()
        if (!session) {
            return { success: false, error: "Non authentifié" }
        }

        let where: any = {}

        // Search functionality
        if (filters?.searchQuery && filters.searchQuery.trim()) {
            where.OR = [
                { clientName: { contains: filters.searchQuery.trim(), mode: 'insensitive' } },
                { id: { contains: filters.searchQuery.trim(), mode: 'insensitive' } },
            ]
        }

        // Date range filter
        if (filters?.dateFrom || filters?.dateTo) {
            where.date = {}
            if (filters.dateFrom) {
                where.date.gte = new Date(filters.dateFrom)
            }
            if (filters.dateTo) {
                where.date.lte = new Date(filters.dateTo + 'T23:59:59.999Z')
            }
        }

        const sales = await prisma.sale.findMany({
            where,
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
            },
            orderBy: { date: 'desc' },
        })

        return {
            success: true,
            data: sales.map(mapSaleData) // Use helper function
        }
    } catch (error) {
        console.error("Export sales error:", error)
        return { success: false, error: "Erreur lors de l'export des ventes" }
    }
}

// Get recent sales (for dashboard) - Fixed return type
export const getRecentSales = async (limit: number = 10): Promise<Sale[]> => {
    try {
        const sales = await prisma.sale.findMany({
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
            },
            orderBy: { date: 'desc' },
            take: limit,
        })

        return sales.map(mapSaleData) // Use helper function
    } catch (error) {
        console.error("Get recent sales error:", error)
        return []
    }
}

// Get sales by date range (for analytics) - Fixed return type
export const getSalesByDateRange = async (
    dateFrom: string,
    dateTo: string
): Promise<Sale[]> => {
    try {
        const sales = await prisma.sale.findMany({
            where: {
                date: {
                    gte: new Date(dateFrom),
                    lte: new Date(dateTo + 'T23:59:59.999Z'),
                },
            },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                description: true,
                            },
                        },
                    },
                },
            },
            orderBy: { date: 'desc' },
        })

        return sales.map(mapSaleData) // Use helper function
    } catch (error) {
        console.error("Get sales by date range error:", error)
        return []
    }
}