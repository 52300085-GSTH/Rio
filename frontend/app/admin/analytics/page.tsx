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
    Cell,
    PieChart,
    Pie,
    ComposedChart,
    Area,
    Legend
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    TrendingUp,
    DollarSign,
    BedDouble,
    Coffee,
    Calendar,
    ArrowUpRight,
    Target,
    Users,
    Zap,
    PieChart as PieChartIcon,
    BarChart3
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";
import { exportToCSV } from "@/lib/csv-export";
import ReportTemplate from "@/components/features/admin/report-template";
import { createRoot } from "react-dom/client";
import { useState } from "react";

const COLORS = ['#f97316', '#fbbf24', '#ea580c', '#d97706', '#f59e0b', '#7c3aed', '#2563eb'];

export default function AnalyticsPage() {
    const [range, setRange] = useState(30);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [isCustom, setIsCustom] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ["revenue-stats", range, startDate, endDate, isCustom],
        queryFn: () => isCustom && startDate && endDate
            ? analyticsApi.getRevenueStats(0, startDate, endDate)
            : analyticsApi.getRevenueStats(range),
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(amount);
    };

    const renderGrowth = (value: number) => {
        if (!value && value !== 0) return null;
        const isPositive = value >= 0;
        return (
            <div className={`flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {isPositive ? <ArrowUpRight className="h-2.5 w-2.5" /> : <TrendingUp className="h-2.5 w-2.5 rotate-180" />}
                {isPositive ? '+' : ''}{value}%
            </div>
        );
    };

    if (isLoading) {
        return (
            <div className="p-6 space-y-6 bg-slate-50/50 min-h-screen">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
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

    const mainStats = [
        {
            title: "Tổng doanh thu",
            value: formatCurrency(data?.overview.totalRevenue || 0),
            comparison: data?.overview.comparisons.revenueGrowth,
            icon: DollarSign,
            color: "text-orange-600",
            bg: "bg-orange-100",
        },
        {
            title: "Công suất phòng",
            value: `${data?.overview.occupancyRate || 0}%`,
            comparison: data?.overview.comparisons.occupancyGrowth,
            icon: Target,
            color: "text-emerald-600",
            bg: "bg-emerald-100",
        },
        {
            title: "Giá TB (ADR)",
            value: formatCurrency(data?.overview.adr || 0),
            comparison: data?.overview.comparisons.adrGrowth,
            icon: Zap,
            color: "text-blue-600",
            bg: "bg-blue-100",
        },
        {
            title: "RevPAR",
            value: formatCurrency(data?.overview.revPar || 0),
            comparison: data?.overview.comparisons.revParGrowth,
            icon: TrendingUp,
            color: "text-purple-600",
            bg: "bg-purple-100",
        },
    ];

    const secondaryStats = [
        {
            title: "Doanh thu phòng",
            value: formatCurrency(data?.overview.totalRoomRevenue || 0),
            comparison: data?.overview.comparisons.roomGrowth,
            icon: BedDouble,
        },
        {
            title: "Doanh thu dịch vụ",
            value: formatCurrency(data?.overview.totalServiceRevenue || 0),
            comparison: data?.overview.comparisons.serviceGrowth,
            icon: Coffee,
        },
        {
            title: "Đơn đặt phòng",
            value: data?.overview.bookingCount || 0,
            comparison: data?.overview.comparisons.bookingGrowth,
            icon: Calendar,
        },
        {
            title: "Số đêm phòng bán",
            value: data?.overview.roomNightsSold || 0,
            icon: Users,
        },
    ];

    return (
        <div className="p-8 space-y-8 bg-slate-50/50 min-h-screen animate-in fade-in duration-700">
            {/* Header Area */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                        Phân tích <span className="text-orange-600">Kinh doanh</span>
                    </h1>
                    <p className="text-slate-500 mt-2 font-medium">
                        Dữ liệu từ {data?.period.start} đến {data?.period.end} ({data?.period.days} ngày)
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-800">
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                        {[
                            { label: "Tuần", value: 7 },
                            { label: "Tháng", value: 30 },
                            { label: "Quý", value: 90 },
                            { label: "6T", value: 180 }
                        ].map((r) => (
                            <button
                                key={r.value}
                                onClick={() => {
                                    setRange(r.value);
                                    setIsCustom(false);
                                }}
                                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${!isCustom && range === r.value
                                    ? "bg-white dark:bg-slate-700 text-orange-600 shadow-sm"
                                    : "text-slate-500 hover:text-slate-800"
                                    }`}
                            >
                                {r.label}
                            </button>
                        ))}
                        <button
                            onClick={() => setIsCustom(true)}
                            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${isCustom
                                ? "bg-white dark:bg-slate-700 text-orange-600 shadow-sm"
                                : "text-slate-500 hover:text-slate-800"
                                }`}
                        >
                            Tùy chỉnh
                        </button>
                    </div>

                    {isCustom && (
                        <div className="flex items-center gap-2 animate-in slide-in-from-left-4">
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 ring-orange-500/20"
                            />
                            <span className="text-slate-300">/</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 ring-orange-500/20"
                            />
                        </div>
                    )}

                    <div className="h-8 w-px bg-slate-200 mx-2" />

                    <div className="flex gap-2">
                        <Button variant="ghost" size="icon" className="rounded-xl hover:bg-orange-50 hover:text-orange-600" onClick={() => {
                            if (!data) return;
                            const exportData = data.performanceTrend.map(item => ({
                                "Ngày": item.date,
                                "Doanh thu": item.revenue,
                                "Số đơn": item.bookings
                            }));
                            exportToCSV(exportData, "bao_cao_kinh_doanh");
                        }}>
                            <Download className="h-5 w-5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-xl hover:bg-orange-50 hover:text-orange-600" onClick={() => window.print()}>
                            <FileText className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Primary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {mainStats.map((stat, i) => (
                    <Card key={i} className="border-0 shadow-sm hover:shadow-md transition-all duration-300 rounded-3xl bg-white dark:bg-slate-900 overflow-hidden border-b-4 border-orange-500/10">
                        <CardContent className="p-6">
                            <div className="flex justify-between items-center">
                                <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                                    <stat.icon className="h-6 w-6" />
                                </div>
                                {renderGrowth(stat.comparison as number)}
                            </div>
                            <div className="mt-4">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                    {stat.title}
                                </p>
                                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                                    {stat.value}
                                </h3>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Secondary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {secondaryStats.map((stat, i) => (
                    <div key={i} className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                        <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500">
                            <stat.icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">{stat.title}</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-sm font-bold text-slate-900 dark:text-white">{stat.value}</span>
                                {stat.comparison !== undefined && renderGrowth(stat.comparison)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Revenue & Bookings Trend */}
                <Card className="lg:col-span-2 border-0 shadow-sm rounded-3xl bg-white dark:bg-slate-900">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-lg font-black flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-orange-500" />
                            Hiệu suất đặt phòng hàng ngày
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[380px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={data?.performanceTrend}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                                    tickFormatter={(val) => new Date(val).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                                    interval={range > 30 ? 5 : 0}
                                />
                                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(v) => `${v / 1000000}M`} />
                                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                    formatter={(v: any, name: any) => [name === 'revenue' ? formatCurrency(v) : v, name === 'revenue' ? 'Doanh thu' : 'Số đơn']}
                                />
                                <Legend verticalAlign="top" height={36} />
                                <Area yAxisId="left" type="monotone" dataKey="revenue" name="Doanh thu" fillOpacity={1} fill="url(#colorRev)" stroke="#f97316" strokeWidth={3} />
                                <Bar yAxisId="right" dataKey="bookings" name="Số đơn" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={20} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Source Mix */}
                <Card className="border-0 shadow-sm rounded-3xl bg-white dark:bg-slate-900 overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-lg font-black flex items-center gap-2">
                            <PieChartIcon className="h-5 w-5 text-orange-500" />
                            Kênh phân phối
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[380px] flex flex-col justify-center">
                        <ResponsiveContainer width="100%" >
                            <PieChart height={220}>
                                <Pie
                                    data={data?.sourceChartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={8}
                                    dataKey="value"
                                >
                                    {data?.sourceChartData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(v: any) => formatCurrency(v)} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="mt-6 space-y-3">
                            {data?.sourceChartData.map((item, index) => (
                                <div key={item.name} className="flex items-center justify-between px-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{item.name}</span>
                                    </div>
                                    <span className="text-xs font-black text-slate-900 dark:text-white">{formatCurrency(item.value)}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Room Type Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-0 shadow-sm rounded-3xl bg-white dark:bg-slate-900">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-lg font-black">Top Loại Phòng Doanh Thu</CardTitle>
                        <TrendingUp className="h-5 w-5 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={data?.roomTypeChartData} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }} width={100} />
                                        <Tooltip formatter={(v: any) => formatCurrency(v)} />
                                        <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20}>
                                            {data?.roomTypeChartData.map((_, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="space-y-4">
                                {data?.roomTypeChartData.slice(0, 5).map((item, index) => (
                                    <div key={item.name} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-xs font-black shadow-sm">
                                                {index + 1}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Doanh thu</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-black text-orange-600">{formatCurrency(item.value)}</p>
                                            <p className="text-[10px] text-slate-400 font-bold">
                                                {((item.value / (data?.overview.totalRoomRevenue || 1)) * 100).toFixed(1)}%
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm rounded-3xl bg-orange-600 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <TrendingUp className="h-48 w-48" />
                    </div>
                    <CardContent className="p-8 h-full flex flex-col justify-between relative z-10">
                        <div>
                            <h3 className="text-xl font-black mb-2">Chỉ số Hiệu quả</h3>
                            <p className="text-orange-100 text-sm font-medium">So sánh giữa doanh thu bán phòng và số phòng hiện có.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mt-8">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-orange-200">ADR Mục tiêu</p>
                                <p className="text-2xl font-black">{formatCurrency(data?.overview.adr || 0)}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-orange-200">RevPAR Thực tế</p>
                                <p className="text-2xl font-black">{formatCurrency(data?.overview.revPar || 0)}</p>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/20">
                            <div className="flex justify-between items-end">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-orange-200">Công suất phòng</p>
                                    <p className="text-4xl font-black mt-1">{data?.overview.occupancyRate || 0}%</p>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-center gap-1 text-xs font-bold bg-white/20 px-2 py-1 rounded-lg">
                                        <ArrowUpRight className="h-3 w-3" />
                                        {data?.overview.comparisons.occupancyGrowth}%
                                    </div>
                                    <p className="text-[10px] mt-1 text-orange-100 font-bold">vs Kỳ trước</p>
                                </div>
                            </div>
                            <div className="mt-4 h-3 bg-white/20 rounded-full overflow-hidden">
                                <div className="h-full bg-white rounded-full transition-all duration-1000" style={{ width: `${data?.overview.occupancyRate || 0}%` }} />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
