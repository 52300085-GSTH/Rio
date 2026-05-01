"use client";

import { useQuery } from "@tanstack/react-query";
import { bookingsApi } from "@/services/bookings.api";
import { useAuthStore } from "@/stores/auth.store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Calendar,
    MapPin,
    CreditCard,
    Clock,
    ChevronRight,
    BedDouble,
    Inbox
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

export default function MyBookingsPage() {
    const { user, isAuthenticated } = useAuthStore();

    const { data: bookingsResponse, isLoading } = useQuery({
        queryKey: ["my-bookings", user?.id],
        queryFn: () => bookingsApi.getBookings({ userId: user?.id }),
        enabled: !!user?.id,
    });

    const bookings = bookingsResponse?.data || [];

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const getStatusConfig = (status: string) => {
        switch (status) {
            case 'PENDING': return { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-700' };
            case 'CONFIRMED': return { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-700' };
            case 'CHECKED_IN': return { label: 'Đang lưu trú', color: 'bg-emerald-100 text-emerald-700' };
            case 'CHECKED_OUT': return { label: 'Đã hoàn thành', color: 'bg-slate-100 text-slate-700' };
            case 'CANCELLED': return { label: 'Đã hủy', color: 'bg-red-100 text-red-700' };
            default: return { label: status, color: 'bg-slate-100' };
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
                <div className="p-4 rounded-full bg-slate-100 mb-4">
                    <Clock className="h-8 w-8 text-slate-400" />
                </div>
                <h2 className="text-2xl font-bold">Vui lòng đăng nhập</h2>
                <p className="text-muted-foreground mt-2 max-w-xs">
                    Bạn cần đăng nhập để xem lịch sử đặt phòng của mình.
                </p>
                <Link href="/auth/login" className="mt-6 px-8 py-3 bg-orange-600 text-white rounded-full font-bold shadow-lg hover:bg-orange-700 transition-all">
                    Đăng nhập ngay
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto py-12 px-6">
            <header className="mb-10">
                <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Phòng của tôi
                </h1>
                <p className="text-muted-foreground mt-2">
                    Theo dõi trạng thái và lịch sử lưu trú của bạn tại Rio Hotel
                </p>
            </header>

            {isLoading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                        <Skeleton key={i} className="h-40 w-full rounded-2xl" />
                    ))}
                </div>
            ) : bookings.length === 0 ? (
                <Card className="border-dashed border-2 border-slate-200 shadow-none rounded-3xl">
                    <CardContent className="py-16 text-center">
                        <div className="inline-flex p-4 rounded-full bg-orange-50 text-orange-600 mb-4">
                            <Inbox className="h-8 w-8" />
                        </div>
                        <h3 className="text-xl font-bold">Bạn chưa có đặt phòng nào</h3>
                        <p className="text-muted-foreground mt-2">
                            Hãy khám phá các phòng tuyệt vời của chúng tôi và đặt ngay hôm nay!
                        </p>
                        <Link href="/rooms" className="inline-block mt-6 text-orange-600 font-bold hover:underline">
                            Xem danh sách phòng trống
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6">
                    {bookings.map((booking: any) => {
                        const status = getStatusConfig(booking.status);
                        const primaryRoom = booking.rooms?.[0]?.room;

                        return (
                            <Card key={booking.id} className="border-0 shadow-xl shadow-slate-200/50 dark:shadow-none rounded-3xl overflow-hidden group hover:scale-[1.01] transition-all duration-300">
                                <CardContent className="p-0">
                                    <div className="flex flex-col md:flex-row">
                                        {/* Room Image Placeholder or Real Image if available */}
                                        <div className="w-full md:w-48 h-40 md:h-auto bg-slate-100 relative overflow-hidden">
                                            {primaryRoom?.roomType?.images?.[0]?.url ? (
                                                <img
                                                    src={primaryRoom.roomType.images[0].url}
                                                    alt="Room"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <BedDouble className="h-12 w-12" />
                                                </div>
                                            )}
                                            <Badge className={`absolute top-3 left-3 ${status.color} border-0 shadow-sm`}>
                                                {status.label}
                                            </Badge>
                                        </div>

                                        {/* Booking Info */}
                                        <div className="flex-1 p-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <p className="text-xs font-bold text-orange-600 uppercase tracking-widest mb-1">
                                                        Mã đặt phòng: #{booking.bookingCode}
                                                    </p>
                                                    <h3 className="text-xl font-extrabold text-slate-800 dark:text-white">
                                                        {primaryRoom?.roomType?.name || "Đang cập nhật..."}
                                                        {booking.rooms?.length > 1 && ` (+${booking.rooms.length - 1} phòng)`}
                                                    </h3>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-lg font-black text-slate-900 dark:text-white">
                                                        {formatCurrency(Number(booking.totalAmount))}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">Tổng cộng</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 py-4 border-y border-slate-100 dark:border-slate-800">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase font-bold tracking-tighter">
                                                        <Calendar className="h-3 w-3" /> Ngày đến
                                                    </div>
                                                    <p className="font-bold text-sm">{formatDate(booking.checkInDate)}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase font-bold tracking-tighter">
                                                        <Calendar className="h-3 w-3" /> Ngày đi
                                                    </div>
                                                    <p className="font-bold text-sm">{formatDate(booking.checkOutDate)}</p>
                                                </div>
                                                <div className="space-y-1 hidden md:block">
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase font-bold tracking-tighter">
                                                        <MapPin className="h-3 w-3" /> Số phòng
                                                    </div>
                                                    <p className="font-bold text-sm">
                                                        {booking.rooms?.map((r: any) => r.room?.roomNumber).join(', ') || "N/A"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex justify-between items-center">
                                                <p className="text-xs text-muted-foreground italic">
                                                    Đặt ngày: {formatDate(booking.createdAt)}
                                                </p>
                                                <Link
                                                    href={`/booking/confirmation/${booking.id}`}
                                                    className="flex items-center gap-1 text-sm font-bold text-orange-600 hover:text-orange-700 transition-colors"
                                                >
                                                    Xem chi tiết <ChevronRight className="h-4 w-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
