"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BedDouble, CheckCircle2, Lock } from "lucide-react";
import { roomHoldService } from "@/services/roomHoldService";

export default function AdminDashboardRoutePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: roomHoldService.getDashboardStats,
    refetchInterval: 15000,
  });

  const stats = [
    {
      title: "Tong so phong",
      value: data?.totalRooms ?? 0,
      icon: BedDouble,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/20",
    },
    {
      title: "Phong trong",
      value: data?.availableRooms ?? 0,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/20",
    },
    {
      title: "Phong dang bi khoa",
      value: data?.lockedRooms ?? 0,
      icon: Lock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950/20",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Tong quan tinh trang van hanh he thong dat phong.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title} className={`border-0 shadow-md ${stat.bg}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                {stat.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className={`text-3xl font-bold ${stat.color}`}>
                  {isLoading ? "..." : stat.value}
                </p>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
