"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Search, Eye, XCircle, Clock, CheckCircle, AlertCircle, Inbox, BedDouble } from "lucide-react";
import { format } from "date-fns";
import { bookingsApi } from "@/services/bookings.api";
import { useAuthStore } from "@/stores/auth.store";
import Link from "next/link";

const STATUS_CONFIG = {
    PENDING: { label: "Chờ xác nhận", color: "bg-yellow-500", icon: Clock },
    CONFIRMED: { label: "Đã xác nhận", color: "bg-blue-500", icon: CheckCircle },
    CHECKED_IN: { label: "Đang ở", color: "bg-green-500", icon: CheckCircle },
    CHECKED_OUT: { label: "Đã trả phòng", color: "bg-slate-500", icon: CheckCircle },
    CANCELLED: { label: "Đã hủy", color: "bg-red-500", icon: XCircle },
    NO_SHOW: { label: "No Show", color: "bg-orange-500", icon: AlertCircle },
};

export default function BookingsDashboard() {
    const { user } = useAuthStore();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const { data: bookingsResponse, isLoading } = useQuery({
        queryKey: ["my-bookings", user?.id, statusFilter],
        queryFn: () => bookingsApi.getBookings({ 
            userId: user?.id,
            status: statusFilter !== "all" ? statusFilter : undefined
        }),
        enabled: !!user?.id,
    });

    const bookings = bookingsResponse?.data || [];

    const filteredBookings = bookings.filter((booking: any) => {
        const matchesSearch =
            booking.bookingCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
            booking.rooms?.[0]?.room?.roomType?.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
    });

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || { label: status, color: "bg-slate-500", icon: Clock };
        const Icon = config.icon;
        return (
            <Badge className={`${config.color} text-white flex items-center gap-1 border-0`}>
                <Icon className="h-3 w-3" />
                {config.label}
            </Badge>
        );
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4">
            <div className="container mx-auto max-w-6xl">
                {/* Header */}
                <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Đặt phòng của tôi
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400">
                        Xem và quản lý các lịch sử đặt phòng của bạn tại Rio Hotel
                    </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <div className="text-2xl font-bold text-orange-600">{bookings.length}</div>
                            <div className="text-sm text-slate-500">Tổng số đơn</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <div className="text-2xl font-bold text-blue-600">
                                {bookings.filter((b: any) => b.status === "CONFIRMED" || b.status === "CHECKED_IN").length}
                            </div>
                            <div className="text-sm text-slate-500">Sắp tới / Đang ở</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <div className="text-2xl font-bold text-green-600">
                                {bookings.filter((b: any) => b.status === "CHECKED_OUT").length}
                            </div>
                            <div className="text-sm text-slate-500">Đã hoàn thành</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <div className="text-2xl font-bold text-slate-600 text-sm overflow-hidden text-ellipsis whitespace-nowrap">
                                {formatCurrency(bookings.reduce((acc: number, b: any) => acc + Number(b.totalAmount), 0))}
                            </div>
                            <div className="text-sm text-slate-500">Tổng chi tiêu</div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card className="mb-6 border-0 shadow-sm">
                    <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Tìm theo mã đơn hoặc loại phòng..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue placeholder="Trạng thái" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                                    <SelectItem value="PENDING">Chờ xác nhận</SelectItem>
                                    <SelectItem value="CONFIRMED">Đã xác nhận</SelectItem>
                                    <SelectItem value="CHECKED_IN">Đang ở</SelectItem>
                                    <SelectItem value="CHECKED_OUT">Đã hoàn thành</SelectItem>
                                    <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Bookings Table */}
                <Card className="border-0 shadow-xl shadow-slate-200/50 dark:shadow-none overflow-hidden rounded-2xl">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50/50 dark:bg-slate-900/50">
                                    <TableHead>Mã đơn</TableHead>
                                    <TableHead>Thông tin phòng</TableHead>
                                    <TableHead>Thời gian</TableHead>
                                    <TableHead>Tổng tiền</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead className="text-right">Thao tác</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array.from({ length: 3 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                                            <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredBookings.length > 0 ? (
                                    filteredBookings.map((booking: any) => (
                                        <TableRow key={booking.id} className="hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="font-mono font-bold text-orange-600">
                                                #{booking.bookingCode}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <BedDouble className="h-4 w-4 text-slate-400" />
                                                    <div>
                                                        <p className="font-medium">
                                                            {booking.rooms?.[0]?.room?.roomType?.name || "N/A"}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {booking.rooms?.map((r: any) => r.room?.roomNumber).join(', ')}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1 text-xs font-medium">
                                                        <Calendar className="h-3 w-3" />
                                                        {format(new Date(booking.checkInDate), "dd/MM")} - {format(new Date(booking.checkOutDate), "dd/MM")}
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground uppercase">{booking.numberOfNights} đêm</p>
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-bold text-slate-900 dark:text-white">
                                                {formatCurrency(Number(booking.totalAmount))}
                                            </TableCell>
                                            <TableCell>{getStatusBadge(booking.status)}</TableCell>
                                            <TableCell className="text-right">
                                                <Link href={`/booking/confirmation/${booking.id}`}>
                                                    <Button variant="ghost" size="icon" className="hover:text-orange-600">
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-20">
                                            <div className="flex flex-col items-center gap-2 text-slate-400">
                                                <Inbox className="h-10 w-10 opacity-20" />
                                                <p>Bạn chưa có yêu cầu đặt phòng nào phù hợp.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
