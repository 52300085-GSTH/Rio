"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import WalkInBookingModal from "@/components/features/admin/walk-in-booking-modal";
import { RoomStatus } from "@/types/room";
import { useState } from "react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    BedDouble,
    MoreHorizontal,
    Edit,
    Trash2,
    Eye,
    Users,
    ImageOff,
    Check,
} from "lucide-react";
import { Room } from "@/types/room";
import { getStatusConfig, getAmenityIcon, formatCurrency } from "./room-utils";

interface RoomGridProps {
    rooms: Room[];
    isLoading?: boolean;
    // Action props
    onView?: (room: Room) => void;
    onEdit?: (room: Room) => void;
    onBook?: (room: Room) => void;
    onMultiBook?: (rooms: Room[]) => void;
    onStatusChange?: (room: Room, status: RoomStatus) => void;
    onDelete?: (room: Room) => void;
}

interface RoomCardProps {
    room: Room;
    isSelectMode?: boolean;
    isSelected?: boolean;
    onSelect?: (room: Room) => void;
    onView?: (room: Room) => void;
    onEdit?: (room: Room) => void;
    onBook?: (room: Room) => void;
    onStatusChange?: (room: Room, status: RoomStatus) => void;
    onDelete?: (room: Room) => void;
}

function RoomCardSkeleton() {
    return (
        <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
            <Skeleton className="h-40 w-full" />
            <CardContent className="p-4 space-y-4">
                <div className="flex justify-between">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-20" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <Skeleton className="h-8 w-8 rounded-lg" />
                </div>
                <div className="flex justify-between items-center">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-8 w-8 rounded-lg" />
                </div>
            </CardContent>
        </Card>
    );
}

function RoomCard({ 
    room, 
    isSelectMode, 
    isSelected, 
    onSelect, 
    onView, 
    onEdit, 
    onBook, 
    onStatusChange, 
    onDelete 
}: RoomCardProps) {
    const statusConfig = getStatusConfig(room.status);
    const roomType = room.roomType;
    const primaryImage = roomType?.images?.find(img => img.isPrimary) || roomType?.images?.[0];
    const imageUrl = primaryImage?.url;

    return (
        <Card 
            className={`border-2 transition-all duration-300 group overflow-hidden relative cursor-pointer ${
                isSelected
                    ? 'border-orange-500 shadow-orange-200 shadow-lg scale-[1.02]'
                    : isSelectMode && room.status === 'AVAILABLE'
                        ? 'border-slate-200 hover:border-orange-300'
                        : `border-transparent shadow-md hover:shadow-xl ${statusConfig.className}`
            }`}
            onClick={() => {
                if (isSelectMode) {
                    onSelect?.(room);
                }
            }}
        >
            {/* Selection Indicator */}
            {isSelectMode && room.status === 'AVAILABLE' && (
                <div className={`absolute top-3 right-3 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected ? 'bg-orange-500 border-orange-500 text-white' : 'bg-white/80 border-slate-300'
                }`}>
                    {isSelected && <Check className="h-4 w-4" />}
                </div>
            )}

            {/* Room Image or Pastel Placeholder */}
            <div className={`h-40 relative ${imageUrl ? 'bg-slate-100 dark:bg-slate-800' : statusConfig.softBg}`}>
                {imageUrl ? (
                    <div className="w-full h-full relative overflow-hidden">
                        <img
                            src={imageUrl}
                            alt={`Phòng ${room.roomNumber}`}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                    </div>
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden">
                        <div className={`p-4 rounded-full ${statusConfig.className.split(' ')[0]} bg-opacity-20 backdrop-blur-sm mb-2`}>
                            <BedDouble className={`h-8 w-8 ${statusConfig.iconColor}`} />
                        </div>
                        <p className={`text-sm font-medium ${statusConfig.textColor}`}>
                            {roomType?.name || "Standard Room"}
                        </p>
                    </div>
                )}

                <div className="absolute bottom-3 left-3 z-10">
                    <p className="text-white/80 text-xs font-medium uppercase tracking-wider">{roomType?.name || "Unknown"}</p>
                    <p className="text-white text-xl font-bold">P. {room.roomNumber}</p>
                </div>

                <Badge
                    variant="secondary"
                    className={`absolute top-3 right-3 ${isSelectMode ? 'hidden' : ''} ${statusConfig.className} border-0 font-semibold shadow-sm backdrop-blur-md`}
                >
                    {statusConfig.label}
                </Badge>
            </div>

            <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center text-sm text-muted-foreground bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                            <Users className="h-3.5 w-3.5 mr-1.5" />
                            <span>{roomType?.capacity || 0}</span>
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                            <BedDouble className="h-3.5 w-3.5 mr-1.5" />
                            <span>Tầng {room.floor}</span>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-lg font-bold text-slate-700 dark:text-slate-200">
                            {formatCurrency(roomType?.basePrice || 0)}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-[1fr,auto] gap-2 mt-4">
                    {!isSelectMode && (
                        <Button
                            className={`w-full shadow-sm ${room.status === 'AVAILABLE'
                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                : room.status === 'CLEANING'
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : room.status === 'OCCUPIED'
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            }`}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (room.status === 'CLEANING') {
                                    onStatusChange?.(room, 'AVAILABLE');
                                } else if (room.status === 'AVAILABLE') {
                                    onBook?.(room);
                                } else {
                                    onView?.(room);
                                }
                            }}
                        >
                            {room.status === 'CLEANING' ? 'Xong dọn dẹp' : 
                             room.status === 'AVAILABLE' ? 'Đặt ngay' : 'Xem chi tiết'}
                        </Button>
                    )}

                    {isSelectMode && room.status === 'AVAILABLE' && (
                        <Button
                            className={`w-full shadow-sm ${isSelected ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}
                            variant="secondary"
                        >
                            {isSelected ? 'Đã chọn' : 'Chọn phòng này'}
                        </Button>
                    )}

                    {!isSelectMode && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button variant="outline" size="icon" className="aspect-square rounded-lg">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl w-48">
                                <DropdownMenuItem onClick={() => onView?.(room)}>
                                    <Eye className="h-4 w-4 mr-2" /> Xem chi tiết
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onEdit?.(room)}>
                                    <Edit className="h-4 w-4 mr-2" /> Chỉnh sửa
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onDelete?.(room)} className="text-red-600">
                                    <Trash2 className="h-4 w-4 mr-2" /> Xóa phòng
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

export function RoomGrid({
    rooms,
    isLoading,
    onView,
    onEdit,
    onBook,
    onMultiBook,
    onStatusChange,
    onDelete,
}: RoomGridProps) {
    const [selectedRooms, setSelectedRooms] = useState<Room[]>([]);
    const [isSelectMode, setIsSelectMode] = useState(false);

    const toggleRoomSelection = (room: Room) => {
        if (!isSelectMode) return;
        if (room.status !== 'AVAILABLE') return;

        setSelectedRooms(prev =>
            prev.find(r => r.id === room.id)
                ? prev.filter(r => r.id !== room.id)
                : [...prev, room]
        );
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                    <RoomCardSkeleton key={i} />
                ))}
            </div>
        );
    }

    if (rooms.length === 0) {
        return (
            <Card className="border-0 shadow-lg rounded-2xl">
                <CardContent className="p-8 text-center text-muted-foreground">
                    Không tìm thấy phòng nào phù hợp với bộ lọc
                </CardContent>
            </Card>
        );
    }

    // Group rooms by floor
    const roomsByFloor = rooms.reduce((acc, room) => {
        const floor = room.floor || 0;
        if (!acc[floor]) acc[floor] = [];
        acc[floor].push(room);
        return acc;
    }, {} as Record<number, Room[]>);

    // Sort floors in descending order
    const sortedFloors = Object.keys(roomsByFloor)
        .map(Number)
        .sort((a, b) => b - a);

    return (
        <div className="space-y-10 relative">
            {/* Multi-select controls */}
            <div className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg flex items-center justify-between transition-all duration-300">
                <div className="flex items-center gap-4">
                    <div className="flex items-center space-x-3">
                        <div
                            className={`w-12 h-6 rounded-full transition-colors duration-300 cursor-pointer relative ${isSelectMode ? 'bg-orange-500' : 'bg-slate-300'}`}
                            onClick={() => {
                                setIsSelectMode(!isSelectMode);
                                if (isSelectMode) setSelectedRooms([]);
                            }}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${isSelectMode ? 'left-7' : 'left-1'}`} />
                        </div>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Chế độ đặt đoàn
                        </span>
                    </div>
                    {isSelectMode && (
                        <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 animate-pulse border-0">
                            Đã chọn: {selectedRooms.length} phòng
                        </Badge>
                    )}
                </div>
                {isSelectMode && selectedRooms.length > 0 && (
                    <Button
                        onClick={() => onMultiBook?.(selectedRooms)}
                        className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-500/30"
                    >
                        Tiếp tục đặt cho đoàn ({selectedRooms.length})
                    </Button>
                )}
            </div>

            {sortedFloors.map((floor) => (
                <div key={floor} className="space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="h-8 w-1 bg-primary rounded-full" />
                        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                            Tầng {floor === 0 ? "G (Trệt)" : floor}
                        </h2>
                        <Badge variant="outline" className="bg-slate-100 dark:bg-slate-800 border-0">
                            {roomsByFloor[floor].length} phòng
                        </Badge>
                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {roomsByFloor[floor]
                            .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
                            .map((room) => (
                                <RoomCard
                                    key={room.id}
                                    room={room}
                                    isSelectMode={isSelectMode}
                                    isSelected={selectedRooms.some(r => r.id === room.id)}
                                    onSelect={toggleRoomSelection}
                                    onView={onView}
                                    onEdit={onEdit}
                                    onBook={onBook}
                                    onStatusChange={onStatusChange}
                                    onDelete={onDelete}
                                />
                            ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

const handleEditWithLog = false; // Internal flag for debugging if needed
