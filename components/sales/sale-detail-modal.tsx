// components/sales/sales-content-wrapper.tsx
"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { 
  Printer, 
  Edit, 
  Trash2, 
  X,
  Loader2,
} from "lucide-react"
import { 
  type Sale,
} from '@/types'


// Sale Detail Modal
export function SaleDetailModal({ 
    sale, 
    onClose, 
    onDelete, 
    onEdit, 
    loading 
  }: { 
    sale: Sale | null, 
    onClose: () => void, 
    onDelete: (id: string) => Promise<void>, 
    onEdit: (sale: Sale) => void, 
    loading: boolean 
  }) {
    const [isDeleting, setIsDeleting] = useState(false);
  
    const generateInvoice = () => {
      if (!sale) return;
      
      const invoiceContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>Facture - ${sale.id}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; color: #333; line-height: 1.6; }
              .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
              .company-info { margin-bottom: 20px; }
              .client-info { margin-bottom: 30px; background: #f8f9fa; padding: 15px; border-radius: 5px; }
              .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              .items-table th, .items-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              .items-table th { background: #f8f9fa; font-weight: bold; }
              .total-section { margin-top: 30px; text-align: right; }
              .total-row { margin: 8px 0; font-size: 1.1em; }
              .total-final { font-size: 1.3em; font-weight: bold; color: #2563eb; border-top: 2px solid #333; padding-top: 10px; }
              .footer { margin-top: 40px; text-align: center; font-size: 0.9em; color: #666; border-top: 1px solid #ddd; padding-top: 20px; }
              .logo { font-size: 1.5em; font-weight: bold; color: #2563eb; }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="logo">VOTRE BOUTIQUE</div>
              <h1>FACTURE</h1>
              <p><strong>N° ${sale.id.substring(0, 8).toUpperCase()}</strong></p>
              <p>Date: ${new Date(sale.date).toLocaleDateString("fr-FR")}</p>
            </div>
  
            <div class="company-info">
              <h3>Informations de l'entreprise</h3>
              <p><strong>Votre Boutique</strong><br>
              123 Rue de la Commerce<br>
              Casablanca, Maroc<br>
              Tél: +212 5 22 XX XX XX<br>
              Email: contact@boutique.ma<br>
              ICE: XXXXXXXXXXXXXXXXX</p>
            </div>
  
            <div class="client-info">
              <h3>Informations du client</h3>
              <p><strong>${sale.clientName || "Client anonyme"}</strong><br>
              Date de vente: ${new Date(sale.date).toLocaleDateString("fr-FR")} à ${new Date(sale.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
  
            <table class="items-table">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Description</th>
                  <th>Quantité</th>
                  <th>Prix Unitaire (MAD)</th>
                  <th>Total (MAD)</th>
                </tr>
              </thead>
              <tbody>
                ${sale.items?.map((item:any) => `
                  <tr>
                    <td><strong>${item.product?.name || 'Produit'}</strong></td>
                    <td>${item.product?.description || '-'}</td>
                    <td style="text-align: center;">${item.quantity}</td>
                    <td style="text-align: right;">${item.unitSellPrice.toLocaleString("fr-FR")}</td>
                    <td style="text-align: right;"><strong>${item.totalSell.toLocaleString("fr-FR")}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
  
            <div class="total-section">
              <div class="total-row">Sous-total: <strong>${sale.totalSell.toLocaleString("fr-FR")} MAD</strong></div>
              <div class="total-row">TVA (20%): <strong>0.00 MAD</strong></div>
              <div class="total-row total-final">TOTAL À PAYER: <strong>${sale.totalSell.toLocaleString("fr-FR")} MAD</strong></div>
            </div>
  
            <div class="footer">
              <p><strong>Merci pour votre confiance !</strong></p>
              <p>Cette facture a été générée automatiquement le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}</p>
              <p><em>Conditions de vente: Paiement comptant - Garantie selon conditions du fabricant</em></p>
            </div>
          </body>
        </html>
      `;
  
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(invoiceContent);
        newWindow.document.close();
        setTimeout(() => {
          newWindow.print();
        }, 250);
      }
    };
  
    const handleDelete = async () => {
      if (!sale) return;
      
      setIsDeleting(true);
      try {
        await onDelete(sale.id);
      } finally {
        setIsDeleting(false);
      }
    };
  
    if (!sale) return null;
  
    return (
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Détails de la vente #{sale.id.substring(0, 8)}</span>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
  
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2">Chargement des détails...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Sale Info */}
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Informations Générales</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Date:</span>
                    <p className="text-sm">{new Date(sale.date).toLocaleDateString("fr-FR")} à {new Date(sale.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Vendeur:</span>
                    <p className="text-sm">{sale.user?.name || "Inconnu"}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">ID de vente:</span>
                    <p className="text-sm font-mono">{sale.id}</p>
                  </div>
                </CardContent>
              </Card>
  
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Client</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Nom:</span>
                    <p className="text-sm">{sale.clientName || "Client anonyme"}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
  
            {/* Items */}
            <Card>
              <CardHeader>
                <CardTitle>Articles vendus ({sale.items?.length || 0})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse bg-white">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left p-3 font-semibold text-gray-900">Article</th>
                        <th className="text-left p-3 font-semibold text-gray-900">Quantité</th>
                        <th className="text-left p-3 font-semibold text-gray-900">Prix Unitaire</th>
                        <th className="text-left p-3 font-semibold text-gray-900">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sale.items?.map((item:any) => (
                        <tr key={item.id} className="border-b border-gray-100">
                          <td className="p-3">
                            <div>
                              <p className="font-medium">{item.product?.name}</p>
                              {item.product?.description && (
                                <p className="text-sm text-gray-600">{item.product.description}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-3">{item.quantity}</td>
                          <td className="p-3">{item.unitSellPrice?.toLocaleString("fr-FR")} MAD</td>
                          <td className="p-3 font-medium">{item.totalSell?.toLocaleString("fr-FR")} MAD</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
  
            {/* Totals */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Coût d'achat total:</span>
                    <span>{sale.totalBuy?.toLocaleString("fr-FR")} MAD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Montant total:</span>
                    <span className="font-medium">{sale.totalSell?.toLocaleString("fr-FR")} MAD</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span className="font-medium">Bénéfice:</span>
                    <span className="font-medium">+{sale.profit?.toLocaleString("fr-FR")} MAD</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Marge:</span>
                    <span>{sale.totalSell ? ((sale.profit / sale.totalSell) * 100).toFixed(1) : 0}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
  
            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={generateInvoice} className="gap-2">
                <Printer className="w-4 h-4" />
                Imprimer Facture
              </Button>
              <Button variant="outline" onClick={() => onEdit(sale)} className="gap-2">
                <Edit className="w-4 h-4" />
                Modifier
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="gap-2" disabled={isDeleting}>
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    Supprimer
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer la vente</AlertDialogTitle>
                    <AlertDialogDescription>
                      Êtes-vous sûr de vouloir supprimer cette vente ? Cette action restaurera le stock des produits et ne peut pas être annulée.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                      {isDeleting ? "Suppression..." : "Supprimer"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}
      </DialogContent>
    );
  }