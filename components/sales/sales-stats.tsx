import { Card, CardContent } from "@/components/ui/card"
import { Euro, TrendingUp, ShoppingCart, Users } from "lucide-react"
import type { Sale } from "@/types"

interface SalesStatsProps {
  sales: Sale[]
}

// Stats Component
export function SalesStats({ stats, loading }: { stats: any, loading: boolean }) {
  const statItems = [
    {
      title: "Total Ventes",
      value: loading ? "..." : stats?.totalSales || 0,
      icon: ShoppingCart,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Chiffre d'Affaires",
      value: loading ? "..." : `${(stats?.totalRevenue || 0).toLocaleString("fr-FR")} MAD`,
      icon: Euro,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      title: "Bénéfices",
      value: loading ? "..." : `${(stats?.totalProfit || 0).toLocaleString("fr-FR")} MAD`,
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
    {
      title: "Bénéfice Moyen",
      value: loading ? "..." : `${(stats?.averageProfit || 0).toLocaleString("fr-FR")} MAD`,
      icon: Users,
      color: "text-orange-600",
      bgColor: "bg-orange-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {statItems.map((stat) => (
        <Card key={stat.title} className="bg-white border border-gray-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
