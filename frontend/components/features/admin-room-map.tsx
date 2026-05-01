"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { bookingsApi } from "@/services/bookings.api";
import { BedDouble, User, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const getStatusColor = (status: string) => {
    switch (status) {
        case "AVAILABLE": return "bg-emerald-500";
        case "OCCUPIED": return "bg-orange-500";
        case "CLEANING": return "bg-amber-500";
        case "MAINTENANCE": return "bg-red-500";
        case "OUT_OF_ORDER": return "bg-slate-500";
        default: return "bg-slate-400";
    }
};

const getBookingStatusBadge = (status: string) => {
    switch (status) {
        case "CONFIRMED":
            return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">Đã đặt</Badge>;
        case "PENDING":
            return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">Chờ TT</Badge>;
        case "CHECKED_IN":
            return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-0">Đã nhận</Badge>;
        default:
            return null;
    }
};

export default function AdminRoomMap() {
    const [rooms, setRooms] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchRoomMap = async () => {
        try {
            const data = await bookingsApi.getAdminRoomMap();
            setRooms(data);
        } catch (error) {
            console.error("Failed to fetch room map:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRoomMap();
        // Refresh every 30 seconds
        const interval = setInterval(fetchRoomMap, 30000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return <div className="h-48 flex items-center justify-center">Đang tải sơ đồ phòng...</div>;
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {rooms.map((room) => (
                <div
                    key={room.id}
                    className="relative group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                    {/* Status indicator line */}
                    <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl ${getStatusColor(room.status)}`} />
                    
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-lg font-bold text-slate-800 dark:text-white">
                            {room.roomNumber}
                        </span>
                        {room.currentBooking && getBookingStatusBadge(room.currentBooking.status)}
                    </div>
                    
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-3 truncate">
                        {room.roomType.name}
                    </p>

                    {room.currentBooking ? (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                    <User className="h-3 w-3 text-slate-600" />
                                </div>
                                <span className="text-xs font-medium truncate">{room.currentBooking.guestName}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                <Clock className="h-3 w-3" />
                                <span>Out: {format(new Date(room.currentBooking.checkOutDate), "dd/MM", { locale: vi })}</span>
                            </div>
                        </div>
                    ) : (
                        <div className="h-10 flex items-center justify-center">
                            <span className="text-xs text-slate-400 font-medium italic">Sẵn sàng</span>
                        </div>
                    )}
                    
                    {/* Hover tooltip/details could go here */}
                </div>
            ))}
        </div>
    );
}
