"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, Eye, Printer, Edit, Trash2, ShoppingCart, Plus, Loader2, ChevronLeft, ChevronRight } from "lucide-react"
import type { Sale, PaginatedSales } from "@/types"

interface SalesTableProps {
  salesData: PaginatedSales
  loading: boolean
  searchTerm: string
  dateFrom: string
  dateTo: string
  onFetchSaleDetail: (saleId: string) => Promise<void>
  onPageChange: (page: number) => void
  router: any // You might want to type this properly
}

// Pagination Component
function Pagination({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  hasNextPage, 
  hasPrevPage 
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between px-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">
          Page {currentPage} sur {totalPages}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!hasPrevPage}
          className="gap-2"
        >
          <ChevronLeft className="w-4 h-4" />
          Précédent
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasNextPage}
          className="gap-2"
        >
          Suivant
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function SalesTable({ 
  salesData, 
  loading, 
  searchTerm, 
  dateFrom, 
  dateTo, 
  onFetchSaleDetail, 
  onPageChange,
  router 
}: SalesTableProps) {

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Historique des Ventes ({salesData.totalCount})
          {loading && <Loader2 className="w-4 h-4 animate-spin inline ml-2" />}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2">Chargement des ventes...</span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse bg-white">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left p-3 font-semibold text-gray-900">Date</th>
                    <th className="text-left p-3 font-semibold text-gray-900">Client</th>
                    <th className="text-left p-3 font-semibold text-gray-900">Montant</th>
                    <th className="text-left p-3 font-semibold text-gray-900">Bénéfice</th>
                    <th className="text-left p-3 font-semibold text-gray-900">Marge</th>
                    <th className="text-left p-3 font-semibold text-gray-900 w-16">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData.sales.map((sale: Sale) => {
                    const margin = sale.totalSell ? ((sale.profit / sale.totalSell) * 100).toFixed(1) : '0';

                    return (
                      <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="p-3">
                          <div>
                            <p className="font-medium text-sm">{new Date(sale.date).toLocaleDateString("fr-FR")}</p>
                            <p className="text-xs text-gray-600">
                              {new Date(sale.date).toLocaleTimeString("fr-FR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </td>
                        <td className="p-3">
                          <div>
                            <p className="font-medium text-sm">{sale.clientName || "Client anonyme"}</p>
                            <p className="text-xs text-gray-600">{sale.items?.length || 0} article(s)</p>
                          </div>
                        </td>
                        <td className="p-3 font-medium">{sale.totalSell?.toLocaleString("fr-FR")} MAD</td>
                        <td className="p-3">
                          <span className="font-medium text-green-600">+{sale.profit?.toLocaleString("fr-FR")} MAD</span>
                        </td>
                        <td className="p-3">
                          <span className="text-sm font-medium">{margin}%</span>
                        </td>
                        <td className="p-3">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={async () => {
                              await onFetchSaleDetail(sale.id);
                            }}
                            className="h-8 w-8"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {salesData.sales.length === 0 && !loading && (
              <div className="text-center py-12">
                <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune vente trouvée</h3>
                <p className="text-gray-600 mb-4">
                  {searchTerm || dateFrom || dateTo ?
                    "Essayez de modifier vos filtres de recherche." :
                    "Commencez par enregistrer votre première vente."
                  }
                </p>
                {!searchTerm && !dateFrom && !dateTo && (
                  <Button
                    onClick={() => router.push('/ventes/nouvelle')}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Nouvelle vente
                  </Button>
                )}
              </div>
            )}

            {/* Pagination */}
            {salesData.totalPages > 1 && (
              <div className="mt-6 pt-4 border-t">
                <Pagination
                  currentPage={salesData.currentPage}
                  totalPages={salesData.totalPages}
                  onPageChange={onPageChange}
                  hasNextPage={salesData.hasNextPage}
                  hasPrevPage={salesData.hasPrevPage}
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}