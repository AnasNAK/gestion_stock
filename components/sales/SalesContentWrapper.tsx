// components/sales/sales-content-wrapper.tsx
"use client"

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import {
  Eye,
  Printer,
  Edit,
  Trash2,
  ShoppingCart,
  Plus,
  Search,
  Calendar,
  Download,
  Euro,
  TrendingUp,
  Users,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import {
  getSalesPaginated,
  getSalesStats,
  getSaleById,
  deleteSale,
  exportSales,
} from '@/lib/actions/sale-actions'
import { type Sale, type PaginatedSales } from '@/types'
import { toast } from 'sonner'
import { SalesStats } from './sales-stats'
import { SaleDetailModal } from './sale-detail-modal'
import { SalesTable } from './sales-table'
import { SalesHeader } from './sales-header'

interface SalesContentWrapperProps {
  searchParams: { [key: string]: string | string[] | undefined }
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

export function SalesContentWrapper({ searchParams }: SalesContentWrapperProps) {
  const router = useRouter();
  const [salesData, setSalesData] = useState<PaginatedSales>({
    sales: [],
    totalCount: 0,
    totalPages: 0,
    currentPage: 1,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.search as string || "");
  const [dateFrom, setDateFrom] = useState(searchParams.dateFrom as string || "");
  const [dateTo, setDateTo] = useState(searchParams.dateTo as string || "");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Fetch sales data
  const fetchSales = async (params: any = {}) => {
    setLoading(true);
    try {
      const result = await getSalesPaginated(params);
      setSalesData(result);
    } catch (error) {
      console.error('Error fetching sales:', error);
      toast.error('Erreur lors du chargement des ventes');
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics
  const fetchStats = async (filters: any = {}) => {
    try {
      const result = await getSalesStats(filters);
      setStats(result);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // Fetch sale detail
  const fetchSaleDetail = async (saleId: string) => {
    setDetailLoading(true);
    try {
      const result = await getSaleById(saleId);
      setSelectedSale(result);
    } catch (error) {
      console.error('Error fetching sale detail:', error);
      toast.error('Erreur lors du chargement des détails');
    } finally {
      setDetailLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    const initialParams = {
      page: parseInt(searchParams.page as string) || 1,
      perPage: 10,
      searchQuery: searchParams.search as string,
      dateFrom: searchParams.dateFrom as string,
      dateTo: searchParams.dateTo as string
    };

    fetchSales(initialParams);
    fetchStats({
      dateFrom: searchParams.dateFrom as string,
      dateTo: searchParams.dateTo as string
    });
  }, []);

  // Update URL when filters change
  const updateURL = (newParams: any) => {
    const params = new URLSearchParams();
    if (newParams.search) params.set('search', newParams.search);
    if (newParams.dateFrom) params.set('dateFrom', newParams.dateFrom);
    if (newParams.dateTo) params.set('dateTo', newParams.dateTo);
    if (newParams.page > 1) params.set('page', newParams.page.toString());

    const newURL = `/ventes${params.toString() ? '?' + params.toString() : ''}`;
    router.push(newURL, { scroll: false });
  };

  // Handle filter changes
  useEffect(() => {
    const filters = {
      page: 1,
      perPage: 10,
      searchQuery: searchTerm,
      dateFrom,
      dateTo
    };

    fetchSales(filters);
    fetchStats({ dateFrom, dateTo });
    updateURL({ search: searchTerm, dateFrom, dateTo, page: 1 });
  }, [searchTerm, dateFrom, dateTo]);

  const handlePageChange = (newPage: number) => {
    const filters = {
      page: newPage,
      perPage: 10,
      searchQuery: searchTerm,
      dateFrom,
      dateTo
    };
    fetchSales(filters);
    updateURL({ search: searchTerm, dateFrom, dateTo, page: newPage });
  };

  const handleDeleteSale = async (saleId: string) => {
    try {
      const result = await deleteSale(saleId);
      if (result.success) {
        toast.success('Vente supprimée avec succès');

        // Refresh data
        const filters = {
          page: salesData.currentPage,
          perPage: 10,
          searchQuery: searchTerm,
          dateFrom,
          dateTo
        };
        await fetchSales(filters);
        await fetchStats({ dateFrom, dateTo });

        setIsDetailModalOpen(false);
        setSelectedSale(null);
      } else {
        toast.error(result.error || 'Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error deleting sale:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleEditSale = (sale: Sale) => {
    router.push(`/ventes/modifier/${sale.id}`);
    setIsDetailModalOpen(false);
  };

  const handleExportSales = async () => {
    try {
      const result = await exportSales({
        searchQuery: searchTerm,
        dateFrom,
        dateTo
      });

      if (result.success && result.data) {
        const csvContent = [
          'ID,Date,Client,Montant,Bénéfice,Marge',
          ...result.data.map((sale: Sale) =>
            `${sale.id},${new Date(sale.date).toLocaleDateString("fr-FR")},${sale.clientName || 'Anonyme'},${sale.totalSell},${sale.profit},${((sale.profit / sale.totalSell) * 100).toFixed(1)}%`
          )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ventes_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);

        toast.success('Export réussi');
      } else {
        toast.error(result.error || 'Erreur lors de l\'export');
      }
    } catch (error) {
      console.error('Error exporting sales:', error);
      toast.error('Erreur lors de l\'export');
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Gestion des Ventes</h1>
        <Button
          onClick={() => router.push('/ventes/nouvelle')}
          className="gap-2 bg-primary hover:bg-primary/80"
        >
          <Plus className="w-4 h-4" />
          Nouvelle Vente
        </Button>
      </div>

      <SalesStats stats={stats} loading={loading} />

      <SalesHeader
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        onExportSales={handleExportSales}
      />

      <SalesTable
        salesData={salesData}
        loading={loading}
        searchTerm={searchTerm}
        dateFrom={dateFrom}
        dateTo={dateTo}
        onFetchSaleDetail={async (saleId: string) => {
          await fetchSaleDetail(saleId);
          setIsDetailModalOpen(true);
        }}
        onPageChange={handlePageChange}
        router={router}
      />

      {/* Sale Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        {selectedSale && (
          <SaleDetailModal
            sale={selectedSale}
            onClose={() => setIsDetailModalOpen(false)}
            onDelete={handleDeleteSale}
            onEdit={handleEditSale}
            loading={detailLoading}
          />
        )}
      </Dialog>
    </div>
  );
}