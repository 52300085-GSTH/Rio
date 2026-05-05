"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    BedDouble,
    Calendar,
    DollarSign,
    Users,
    TrendingUp,
    TrendingDown,
    ArrowUpRight,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
} from "lucide-react";
import AdminRoomMap from "@/components/features/admin-room-map";
import { useEffect, useState } from "react";
import { bookingsApi } from "@/services/bookings.api";
import { analyticsApi } from "@/services/analytics.api";
import { exportToCSV } from "@/lib/csv-export";
import { Download, FileText, Printer } from "lucide-react";
import WalkInBookingModal from "@/components/features/admin/walk-in-booking-modal";
import ReportTemplate from "@/components/features/admin/report-template";
import { createRoot } from "react-dom/client";

// Mock data for stats
const stats = [
    {
        title: "Tổng doanh thu",
        value: "125.5M",
        unit: "VNĐ",
        change: "+12.5%",
        trend: "up",
        icon: DollarSign,
        color: "from-emerald-500 to-teal-500",
    },
    {
        title: "Đặt phòng hôm nay",
        value: "24",
        unit: "phòng",
        change: "+8%",
        trend: "up",
        icon: Calendar,
        color: "from-orange-500 to-amber-500",
    },
    {
        title: "Phòng trống",
        value: "18",
        unit: "phòng",
        change: "-3",
        trend: "down",
        icon: BedDouble,
        color: "from-amber-500 to-orange-500",
    },
    {
        title: "Khách đang lưu trú",
        value: "156",
        unit: "khách",
        change: "+5%",
        trend: "up",
        icon: Users,
        color: "from-purple-500 to-pink-500",
    },
];

// Mock recent bookings
const recentBookings = [
    {
        id: "BK001",
        guest: "Nguyễn Văn A",
        room: "Deluxe 301",
        checkIn: "2024-12-11",
        checkOut: "2024-12-13",
        status: "confirmed",
        amount: "2,400,000đ",
    },
    {
        id: "BK002",
        guest: "Trần Thị B",
        room: "Suite 501",
        checkIn: "2024-12-12",
        checkOut: "2024-12-15",
        status: "pending",
        amount: "5,600,000đ",
    },
    {
        id: "BK003",
        guest: "Lê Văn C",
        room: "Standard 102",
        checkIn: "2024-12-11",
        checkOut: "2024-12-12",
        status: "checked-in",
        amount: "800,000đ",
    },
    {
        id: "BK004",
        guest: "Phạm Thị D",
        room: "Deluxe 205",
        checkIn: "2024-12-10",
        checkOut: "2024-12-11",
        status: "cancelled",
        amount: "1,200,000đ",
    },
];

const getStatusConfig = (status: string) => {
    switch (status) {
        case "confirmed":
            return { label: "Đã xác nhận", icon: CheckCircle2, className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" };
        case "pending":
            return { label: "Chờ xử lý", icon: Clock, className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" };
        case "checked-in":
            return { label: "Đã nhận phòng", icon: CheckCircle2, className: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" };
        case "cancelled":
            return { label: "Đã hủy", icon: XCircle, className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" };
        default:
            return { label: status, icon: AlertCircle, className: "bg-slate-100 text-slate-700" };
    }
};

const formatCurrency = (amount: number) => {
    if (amount >= 1000000) {
        return (amount / 1000000).toFixed(1) + "M";
    }
    return new Intl.NumberFormat('vi-VN').format(amount);
};

export default function AdminDashboardPage() {
    const [dashboardStats, setDashboardStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);

    const fetchStats = async () => {
        try {
            const data = await bookingsApi.getAdminStats();
            setDashboardStats(data);
        } catch (error) {
            console.error("Failed to fetch stats:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);
    const handleExportReport = async () => {
        try {
            const data = await analyticsApi.getRevenueStats();
            
            const printWindow = window.open('', '_blank', 'width=1000,height=900');
            if (!printWindow) return;

            printWindow.document.write('<html><head><title>Báo cáo doanh thu - Stayzy Hotel</title>');
            printWindow.document.write('<script src="https://cdn.tailwindcss.com"></script>');
            printWindow.document.write('<style>@media print { .no-print { display: none; } }</style>');
            printWindow.document.write('</head><body>');
            printWindow.document.write('<div id="report-root"></div>');
            printWindow.document.write('</body></html>');
            printWindow.document.close();

            setTimeout(() => {
                const root = createRoot(printWindow.document.getElementById('report-root')!);
                root.render(<ReportTemplate 
                    data={data} 
                    reportDate={new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })} 
                />);
                
                setTimeout(() => {
                    printWindow.print();
                    // printWindow.close(); // Keep open so user can save as PDF manually
                }, 500);
            }, 1000);
        } catch (error) {
            console.error("Failed to export report:", error);
        }
    };

    const dynamicStats = [
        {
            title: "Tổng doanh thu",
            value: formatCurrency(Number(dashboardStats?.totalRevenue || 0)),
            unit: "VNĐ",
            change: "+12.5%",
            trend: "up",
            icon: DollarSign,
            color: "from-emerald-500 to-teal-500",
        },
        {
            title: "Đặt phòng hôm nay",
            value: dashboardStats?.todayBookings || 0,
            unit: "phòng",
            change: "+8%",
            trend: "up",
            icon: Calendar,
            color: "from-orange-500 to-amber-500",
        },
        {
            title: "Phòng trống",
            value: dashboardStats?.roomStats?.find((s: any) => s.status === "AVAILABLE")?._count || 0,
            unit: "phòng",
            change: "-3",
            trend: "down",
            icon: BedDouble,
            color: "from-amber-500 to-orange-500",
        },
        {
            title: "Khách đang lưu trú",
            value: dashboardStats?.activeGuests || 0,
            unit: "khách",
            change: "+5%",
            trend: "up",
            icon: Users,
            color: "from-purple-500 to-pink-500",
        },
    ];
    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-400 bg-clip-text text-transparent">
                        Dashboard
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Xin chào! Đây là tổng quan hoạt động hôm nay.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="rounded-xl">
                        <Clock className="h-4 w-4 mr-2" />
                        Tuần này
                    </Button>
                    <Button 
                        className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 gap-2"
                        onClick={handleExportReport}
                    >
                        <FileText className="h-4 w-4" />
                        Xuất báo cáo PDF
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {dynamicStats.map((stat, index) => (
                    <Card
                        key={index}
                        className="relative overflow-hidden border-0 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl"
                    >
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                                    <div className="flex items-baseline gap-1 mt-2">
                                        <span className="text-3xl font-bold">{stat.value}</span>
                                        <span className="text-sm text-muted-foreground">{stat.unit}</span>
                                    </div>
                                    <div className="flex items-center gap-1 mt-2">
                                        {stat.trend === "up" ? (
                                            <TrendingUp className="h-4 w-4 text-emerald-500" />
                                        ) : (
                                            <TrendingDown className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={stat.trend === "up" ? "text-emerald-500 text-sm" : "text-red-500 text-sm"}>
                                            {stat.change}
                                        </span>
                                        <span className="text-xs text-muted-foreground">vs tuần trước</span>
                                    </div>
                                </div>
                                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg`}>
                                    <stat.icon className="h-6 w-6 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Recent Bookings & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Bookings */}
                <Card className="lg:col-span-2 border-0 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-lg">Đặt phòng gần đây</CardTitle>
                            <CardDescription>Cập nhật realtime</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="text-orange-600">
                            Xem tất cả
                            <ArrowUpRight className="h-4 w-4 ml-1" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {recentBookings.map((booking) => {
                                const statusConfig = getStatusConfig(booking.status);
                                return (
                                    <div
                                        key={booking.id}
                                        className="flex items-center justify-between p-4 rounded-xl bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100/50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-medium">
                                                {booking.guest.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-medium">{booking.guest}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {booking.room} • {booking.checkIn}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Badge className={`${statusConfig.className} border-0 rounded-lg px-3 py-1`}>
                                                <statusConfig.icon className="h-3 w-3 mr-1" />
                                                {statusConfig.label}
                                            </Badge>
                                            <span className="font-semibold text-sm">{booking.amount}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="border-0 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl">
                    <CardHeader>
                        <CardTitle className="text-lg">Thao tác nhanh</CardTitle>
                        <CardDescription>Các tác vụ thường dùng</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Button
                            variant="outline"
                            className="w-full justify-start rounded-xl h-12 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:text-orange-600 hover:border-orange-200"
                            onClick={() => setIsWalkInModalOpen(true)}
                        >
                            <Calendar className="h-5 w-5 mr-3 text-orange-500" />
                            Tạo đặt phòng mới (Walk-in)
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full justify-start rounded-xl h-12 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-600 hover:border-emerald-200"
                        >
                            <CheckCircle2 className="h-5 w-5 mr-3 text-emerald-500" />
                            Xác nhận check-in
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full justify-start rounded-xl h-12 hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:text-amber-600 hover:border-amber-200"
                        >
                            <BedDouble className="h-5 w-5 mr-3 text-amber-500" />
                            Thêm phòng mới
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full justify-start rounded-xl h-12 hover:bg-purple-50 dark:hover:bg-purple-950/30 hover:text-purple-600 hover:border-purple-200"
                        >
                            <Users className="h-5 w-5 mr-3 text-purple-500" />
                            Quản lý khách hàng
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* Room Status Overview */}
            <Card className="border-0 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-lg">Sơ đồ phòng thực tế</CardTitle>
                        <CardDescription>Trạng thái và tên khách hàng đang lưu trú</CardDescription>
                    </div>
                    <div className="flex gap-4 text-xs font-medium">
                        <div className="flex items-center gap-1.5">
                            <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                            <span>Trống</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="h-2 w-2 rounded-full bg-orange-500"></div>
                            <span>Có khách</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="h-2 w-2 rounded-full bg-amber-500"></div>
                            <span>Dọn dẹp</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="h-2 w-2 rounded-full bg-red-500"></div>
                            <span>Bảo trì</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <AdminRoomMap />
                </CardContent>
            </Card>

            <WalkInBookingModal 
                isOpen={isWalkInModalOpen}
                onClose={() => setIsWalkInModalOpen(false)}
                onSuccess={() => {
                    fetchStats();
                    // Window reload to refresh AdminRoomMap if needed or use a shared state/context
                    window.location.reload(); 
                }}
            />
        </div>
    );
}
