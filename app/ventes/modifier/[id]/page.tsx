// app/ventes/modifier/[id]/page.tsx
import { notFound } from 'next/navigation'
import { getSaleById } from '@/lib/actions/sale-actions'
import { SaleForm } from '@/components/sales/sale-form'
import { EditSaleForm } from '@/components/sales/edit-sale-form'
import { DashboardLayout } from '@/components/layout/dashboard-layout'

interface EditSalePageProps {
  params: Promise<{
    id: string
  }>
}

export default async function EditSalePage({ params }: EditSalePageProps) {
  const sale = await getSaleById((await params).id)

  if (!sale) {
    notFound()
  }

  return (

    <DashboardLayout title="Nouvelle Vente" subtitle="Enregistrez une nouvelle transaction commerciale.">
      <EditSaleForm sale={sale} />
    </DashboardLayout>
  )
}