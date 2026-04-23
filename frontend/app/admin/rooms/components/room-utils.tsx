import { Wifi, Tv, Wind, Coffee, Bath } from "lucide-react";
import { RoomStatus } from "@/types/room";

// Re-export types for convenience
export type { Room, RoomType, RoomStatus } from "@/types/room";

export const getStatusConfig = (status: RoomStatus) => {
    switch (status) {
        case "AVAILABLE":
            return {
                label: "Sẵn sàng",
                actionLabel: "Nhận phòng",
                variant: "success",
                className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                borderColor: "border-l-green-500",
                textColor: "text-green-600",
                softBg: "bg-green-50 dark:bg-green-900/10",
                iconColor: "text-green-500"
            };
        case "OCCUPIED":
            return {
                label: "Đang có khách",
                actionLabel: "Thanh toán",
                variant: "destructive",
                className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
                borderColor: "border-l-red-500",
                textColor: "text-red-600",
                softBg: "bg-red-50 dark:bg-red-900/10",
                iconColor: "text-red-500"
            };
        case "LOCKED":
            return {
                label: "Đang khóa",
                actionLabel: "Force Unlock",
                variant: "warning",
                className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
                borderColor: "border-l-yellow-500",
                textColor: "text-yellow-700",
                softBg: "bg-yellow-50 dark:bg-yellow-900/10",
                iconColor: "text-yellow-500",
            };
        case "HOLDING":
            return {
                label: "Đang giữ chỗ",
                actionLabel: "Hủy giữ chỗ",
                variant: "warning",
                className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
                borderColor: "border-l-yellow-500",
                textColor: "text-yellow-700",
                softBg: "bg-yellow-50 dark:bg-yellow-900/10",
                iconColor: "text-yellow-500",
            };
        case "BOOKED":
            return {
                label: "Đã đặt",
                actionLabel: "Đã đặt",
                variant: "destructive",
                className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
                borderColor: "border-l-red-500",
                textColor: "text-red-700",
                softBg: "bg-red-50 dark:bg-red-900/10",
                iconColor: "text-red-500",
            };
        case "CLEANING":
            return {
                label: "Đang dọn",
                actionLabel: "Xong",
                variant: "warning",
                className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                borderColor: "border-l-amber-500",
                textColor: "text-amber-600",
                softBg: "bg-amber-50 dark:bg-amber-900/10",
                iconColor: "text-amber-500"
            };
        case "MAINTENANCE":
            return {
                label: "Bảo trì",
                actionLabel: "Xong",
                variant: "warning",
                className: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
                borderColor: "border-l-orange-500",
                textColor: "text-orange-600",
                softBg: "bg-orange-50 dark:bg-orange-900/10",
                iconColor: "text-orange-500"
            };
        case "OUT_OF_ORDER":
            return {
                label: "Hỏng",
                actionLabel: "Sửa",
                variant: "secondary",
                className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400",
                borderColor: "border-l-slate-500",
                textColor: "text-slate-600",
                softBg: "bg-slate-50 dark:bg-slate-900/10",
                iconColor: "text-slate-500"
            };
        default:
            return {
                label: status,
                actionLabel: "Chi tiết",
                variant: "default",
                className: "bg-slate-100 text-slate-700",
                borderColor: "border-l-slate-300",
                textColor: "text-slate-600",
                softBg: "bg-slate-50",
                iconColor: "text-slate-400"
            };
    }
};

export const getAmenityIcon = (amenity: string) => {
    const amenityLower = amenity.toLowerCase();
    if (amenityLower.includes("wifi")) return <Wifi className="h-4 w-4" />;
    if (amenityLower.includes("tv") || amenityLower.includes("television")) return <Tv className="h-4 w-4" />;
    if (amenityLower.includes("ac") || amenityLower.includes("air")) return <Wind className="h-4 w-4" />;
    if (amenityLower.includes("minibar") || amenityLower.includes("coffee")) return <Coffee className="h-4 w-4" />;
    if (amenityLower.includes("bath") || amenityLower.includes("tub")) return <Bath className="h-4 w-4" />;
    return null;
};

export const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
    }).format(amount);
};

export const statusOptions: { value: RoomStatus; label: string }[] = [
    { value: "AVAILABLE", label: "Trống" },
    { value: "HOLDING", label: "Đang giữ chỗ" },
    { value: "LOCKED", label: "Đang khóa" },
    { value: "BOOKED", label: "Đã đặt" },
    { value: "OCCUPIED", label: "Đang sử dụng" },
    { value: "CLEANING", label: "Đang dọn" },
    { value: "MAINTENANCE", label: "Bảo trì" },
    { value: "OUT_OF_ORDER", label: "Hỏng" },
];
