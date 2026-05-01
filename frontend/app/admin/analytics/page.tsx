"use client";

import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/services/analytics.api";
import { 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer, 
    LineChart, 
    Line,
    Cell
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
    TrendingUp, 
    DollarSign, 
    BedDouble, 
    Coffee, 
    Calendar,
    ArrowUpRight
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ['#f97316', '#fbbf24', '#ea580c', '#d97706', '#f59e0b'];

export default function AnalyticsPage() {
    const { data, isLoading } = useQuery({
        queryKey: ["revenue-stats"],
        queryFn: () => analyticsApi.getRevenueStats(),
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    if (isLoading) {
        return (
            <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map((i) => (
                        <Skeleton key={i} className="h-32 w-full rounded-2xl" />
                    ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Skeleton className="h-[400px] w-full rounded-2xl" />
                    <Skeleton className="h-[400px] w-full rounded-2xl" />
                </div>
            </div>
        );
    }

    const stats = [
        {
            title: "Tổng doanh thu",
            value: formatCurrency(data?.overview.totalRevenue || 0),
            icon: DollarSign,
            color: "text-orange-600",
            bg: "bg-orange-50 dark:bg-orange-950/20",
        },
        {
            title: "Doanh thu phòng",
            value: formatCurrency(data?.overview.totalRoomRevenue || 0),
            icon: BedDouble,
            color: "text-blue-600",
            bg: "bg-blue-50 dark:bg-blue-950/20",
        },
        {
            title: "Doanh thu dịch vụ",
            value: formatCurrency(data?.overview.totalServiceRevenue || 0),
            icon: Coffee,
            color: "text-amber-600",
            bg: "bg-amber-50 dark:bg-amber-950/20",
        },
        {
            title: "Tổng đơn đặt",
            value: data?.overview.bookingCount || 0,
            icon: Calendar,
            color: "text-emerald-600",
            bg: "bg-emerald-50 dark:bg-emerald-950/20",
        },
    ];

    return (
        <div className="p-6 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        Báo cáo kinh doanh
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Tổng quan về tình hình doanh thu và hiệu suất khách sạn
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-1.5 rounded-full">
                    <TrendingUp className="h-4 w-4" />
                    +12.5% so với tháng trước
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-0 shadow-lg shadow-slate-200/50 dark:shadow-none rounded-2xl overflow-hidden group hover:scale-[1.02] transition-all duration-300">
                        <CardContent className="p-6">
                            <div className="flex justify-between items-start">
                                <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon className="h-6 w-6" />
                                </div>
                                <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
                            </div>
                            <div className="mt-4">
                                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                                    {stat.title}
                                </p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                                    {stat.value}
                                </h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Revenue Trend */}
                <Card className="border-0 shadow-xl rounded-3xl overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-orange-500" />
                            Xu hướng doanh thu (7 ngày)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data?.revenueTrend}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{fill: '#94a3b8', fontSize: 12}}
                                    dy={10}
                                    tickFormatter={(val) => val.split('-').slice(1).join('/')}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{fill: '#94a3b8', fontSize: 12}}
                                    tickFormatter={(val) => `${val / 1000000}M`}
                                />
                                <Tooltip 
                                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                    formatter={(value: any) => [formatCurrency(value), "Doanh thu"]}
                                />
                                <Line 
                                    type="monotone" 
                                    dataKey="revenue" 
                                    stroke="#f97316" 
                                    strokeWidth={4} 
                                    dot={{fill: '#f97316', r: 6, strokeWidth: 2, stroke: '#fff'}}
                                    activeDot={{r: 8}}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Revenue by Room Type */}
                <Card className="border-0 shadow-xl rounded-3xl overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <BedDouble className="h-5 w-5 text-orange-500" />
                            Doanh thu theo loại phòng
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data?.roomTypeChartData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                <XAxis type="number" hide />
                                <YAxis 
                                    dataKey="name" 
                                    type="category" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}}
                                    width={120}
                                />
                                <Tooltip 
                                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                    formatter={(value: any) => [formatCurrency(value), "Doanh thu"]}
                                />
                                <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={32}>
                                    {data?.roomTypeChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
