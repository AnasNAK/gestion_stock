"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Save, ShoppingCart, Plus, Minus, Trash2, User, Calculator, Search } from "lucide-react"
import { useState, useMemo } from "react"
import Link from "next/link"
import { createSale } from "@/lib/actions/sale-actions"
import { searchProducts } from "@/lib/actions/product-actions"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Product, CreateSaleInput } from "@/types"

interface SaleFormProps {
  products: Product[]
}

interface SaleItem {
  product: Product
  quantity: number
  sellPrice: number
}

export function SaleForm({ products: initialProducts }: SaleFormProps) {
  const router = useRouter()
  const [clientName, setClientName] = useState("")
  const [saleItems, setSaleItems] = useState<SaleItem[]>([])
  const [selectedProductId, setSelectedProductId] = useState("")
  const [productSearch, setProductSearch] = useState("")
  const [isProductSelectOpen, setIsProductSelectOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchResults, setSearchResults] = useState<Product[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Handle product search
  const handleProductSearch = async (query: string) => {
    setProductSearch(query)
    setIsProductSelectOpen(true)

    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    try {
      const results = await searchProducts(query)
      setSearchResults(results.filter(product => product.stockQty > 0))
    } catch (error) {
      console.error("Error searching products:", error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  // Get products to display (search results or initial products)
  const filteredProducts = useMemo(() => {
    if (productSearch.trim() && searchResults.length > 0) {
      return searchResults
    }
    
    if (productSearch.trim() && searchResults.length === 0 && !isSearching) {
      return []
    }
    
    return initialProducts.filter(product => product.stockQty > 0)
  }, [initialProducts, searchResults, productSearch, isSearching])

  const selectedProduct = searchResults.find(p => p.id === selectedProductId) || 
                      initialProducts.find(p => p.id === selectedProductId)

  const addProduct = () => {
    const product = selectedProduct
    if (!product) return

    const existingItem = saleItems.find((item) => item.product.id === product.id)
    if (existingItem) {
      setSaleItems(
        saleItems.map((item) => (item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)),
      )
    } else {
      setSaleItems([
        ...saleItems,
        {
          product,
          quantity: 1,
          sellPrice: product.buyPrice * 1.3, // 30% markup by default
        },
      ])
    }
    setSelectedProductId("")
    setProductSearch("")
    setIsProductSelectOpen(false)
    setSearchResults([])
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeProduct(productId)
      return
    }
    setSaleItems(saleItems.map((item) => (item.product.id === productId ? { ...item, quantity } : item)))
  }

  const updateSellPrice = (productId: string, sellPrice: number) => {
    setSaleItems(saleItems.map((item) => (item.product.id === productId ? { ...item, sellPrice } : item)))
  }

  const removeProduct = (productId: string) => {
    setSaleItems(saleItems.filter((item) => item.product.id !== productId))
  }

  const totalBuy = saleItems.reduce((sum, item) => sum + item.product.buyPrice * item.quantity, 0)
  const totalSell = saleItems.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0)
  const totalProfit = totalSell - totalBuy
  const marginPercent = totalSell > 0 ? ((totalProfit / totalSell) * 100).toFixed(1) : "0"

  const handleSubmit = async (shouldPrint = false) => {
    if (saleItems.length === 0) {
      toast.error("Veuillez ajouter au moins un produit à la vente")
      return
    }

    setIsSubmitting(true)

    try {
      // Convert form data to match CreateSaleInput type
      const saleData: CreateSaleInput = {
        client_name: clientName.trim() || undefined,
        sale_items: saleItems.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_buy_price: item.product.buyPrice,
          unit_sell_price: item.sellPrice,
          total_buy: item.product.buyPrice * item.quantity,
          total_sell: item.sellPrice * item.quantity
        })),
        total_buy: totalBuy,
        total_sell: totalSell,
        profit: totalProfit
      }

      const result = await createSale(saleData, shouldPrint)

      if (result.success) {
        toast.success("Vente enregistrée avec succès!")
        if (shouldPrint && result.invoiceUrl) {
          window.open(result.invoiceUrl, '_blank')
        }
        router.push("/ventes")
      } else {
        toast.error(result.error || "Erreur lors de l'enregistrement de la vente")
      }
    } catch (error) {
      toast.error("Erreur inattendue lors de l'enregistrement")
      console.error("Sale submission error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/ventes">
          <Button variant="outline" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Nouvelle Vente</h1>
          <p className="text-muted-foreground">Enregistrez une nouvelle transaction</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Client Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Informations Client
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client_name">Nom du client</Label>
              <Input
                id="client_name"
                placeholder="Nom du client (optionnel)"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Sale Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Résumé
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Coût total:</span>
                <span className="font-medium">{totalBuy.toLocaleString("fr-FR")} MAD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Prix de vente:</span>
                <span className="font-medium">{totalSell.toLocaleString("fr-FR")} MAD</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Bénéfice:</span>
                <span className="text-green-600">+{totalProfit.toLocaleString("fr-FR")} MAD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Marge:</span>
                <span className="font-medium">{marginPercent}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full gap-2" 
              disabled={saleItems.length === 0 || isSubmitting}
              onClick={() => handleSubmit(false)}
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? "Enregistrement..." : "Enregistrer la vente"}
            </Button>
            <Button 
              variant="outline" 
              className="w-full gap-2 bg-transparent" 
              disabled={saleItems.length === 0 || isSubmitting}
              onClick={() => handleSubmit(true)}
            >
              <ShoppingCart className="w-4 h-4" />
              Enregistrer et imprimer
            </Button>
            <Link href="/ventes">
              <Button variant="outline" className="w-full bg-transparent" disabled={isSubmitting}>
                Annuler
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Product Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Ajouter des Produits</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Rechercher un produit..."
                  value={productSearch}
                  onChange={(e) => handleProductSearch(e.target.value)}
                  onFocus={() => setIsProductSelectOpen(true)}
                  className="pl-10"
                />
              </div>
              
              {isProductSelectOpen && (
                <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                  {isSearching ? (
                    <div className="p-3 text-muted-foreground text-center">
                      Recherche en cours...
                    </div>
                  ) : filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                        onClick={() => {
                          setSelectedProductId(product.id)
                          setProductSearch(product.name)
                          setIsProductSelectOpen(false)
                        }}
                      >
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-muted-foreground">
                          Stock: {product.stockQty} - {product.buyPrice.toLocaleString("fr-FR")} MAD
                        </div>
                        {product.description && (
                          <div className="text-xs text-muted-foreground mt-1">
                            {product.description}
                          </div>
                        )}
                      </div>
                    ))
                  ) : productSearch.trim() ? (
                    <div className="p-3 text-muted-foreground text-center">
                      Aucun produit trouvé pour "{productSearch}"
                    </div>
                  ) : (
                    <div className="p-3 text-muted-foreground text-center">
                      Tapez pour rechercher des produits
                    </div>
                  )}
                </div>
              )}
            </div>
            <Button 
              onClick={addProduct} 
              disabled={!selectedProductId} 
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Ajouter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Selected Products List */}
      {saleItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Produits Sélectionnés ({saleItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead>Prix d'achat</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Prix de vente</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Bénéfice</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {saleItems.map((item) => {
                    const totalItemSell = item.sellPrice * item.quantity
                    const totalItemBuy = item.product.buyPrice * item.quantity
                    const itemProfit = totalItemSell - totalItemBuy

                    return (
                      <TableRow key={item.product.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{item.product.name}</p>
                            <p className="text-sm text-muted-foreground">Stock: {item.product.stockQty}</p>
                          </div>
                        </TableCell>
                        <TableCell>{item.product.buyPrice.toLocaleString("fr-FR")} MAD</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 bg-transparent"
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 bg-transparent"
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              disabled={item.quantity >= item.product.stockQty}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.sellPrice}
                            onChange={(e) => updateSellPrice(item.product.id, Number.parseFloat(e.target.value) || 0)}
                            className="w-24"
                          />
                        </TableCell>
                        <TableCell className="font-medium">{totalItemSell.toLocaleString("fr-FR")} MAD</TableCell>
                        <TableCell>
                          <span className={itemProfit >= 0 ? "text-green-600" : "text-red-600"}>
                            {itemProfit >= 0 ? "+" : ""}
                            {itemProfit.toLocaleString("fr-FR")} MAD
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeProduct(item.product.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Click outside to close dropdown */}
      {isProductSelectOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsProductSelectOpen(false)}
        />
      )}
    </div>
  )
}