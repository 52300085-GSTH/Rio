"use client";

import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bookingsApi } from "@/services/bookings.api";
import { roomsApi } from "@/services/rooms.api";
import { toast } from "sonner";
import { Calendar as CalendarIcon, User, Phone, Mail, BedDouble } from "lucide-react";

interface WalkInBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function WalkInBookingModal({ isOpen, onClose, onSuccess }: WalkInBookingModalProps) {
    const [loading, setLoading] = useState(false);
    const [roomTypes, setRoomTypes] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        guestName: "",
        guestEmail: "",
        guestPhone: "",
        roomTypeId: "",
        checkInDate: new Date().toISOString().split('T')[0],
        checkOutDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        numberOfGuests: 1,
    });

    useEffect(() => {
        const fetchRoomTypes = async () => {
            try {
                const data = await roomsApi.getRoomTypes();
                setRoomTypes(data.data);
            } catch (error) {
                console.error("Failed to fetch room types:", error);
            }
        };
        if (isOpen) fetchRoomTypes();
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // In a real app, you'd get the current admin user ID
            const adminUserId = "00000000-0000-0000-0000-000000000000"; // Mock admin ID

            await bookingsApi.createBooking({
                userId: adminUserId,
                roomTypeId: formData.roomTypeId,
                checkInDate: new Date(formData.checkInDate),
                checkOutDate: new Date(formData.checkOutDate),
                guestName: formData.guestName,
                guestEmail: formData.guestEmail,
                guestPhone: formData.guestPhone,
                numberOfGuests: formData.numberOfGuests,
                status: "CHECKED_IN", // Direct check-in for walk-ins
                bookingSource: "RECEPTION",
            } as any);

            toast.success("Đã tạo đặt phòng và Check-in thành công!", {
                style: { backgroundColor: '#10b981', color: '#fff' }
            });
            onSuccess();
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Lỗi khi tạo đặt phòng");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px] rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BedDouble className="h-5 w-5 text-orange-500" />
                        Tạo đặt phòng trực tiếp (Walk-in)
                    </DialogTitle>
                    <DialogDescription>
                        Nhập thông tin khách hàng để thực hiện Check-in ngay lập tức.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="guestName">Họ tên khách hàng</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                                <Input
                                    id="guestName"
                                    placeholder="Nguyễn Văn A"
                                    className="pl-9 rounded-xl"
                                    required
                                    value={formData.guestName}
                                    onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="guestPhone">Số điện thoại</Label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                                <Input
                                    id="guestPhone"
                                    placeholder="090..."
                                    className="pl-9 rounded-xl"
                                    required
                                    value={formData.guestPhone}
                                    onChange={(e) => setFormData({ ...formData, guestPhone: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="guestEmail">Email</Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                            <Input
                                id="guestEmail"
                                type="email"
                                placeholder="khachhang@example.com"
                                className="pl-9 rounded-xl"
                                required
                                value={formData.guestEmail}
                                onChange={(e) => setFormData({ ...formData, guestEmail: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Loại phòng</Label>
                        <Select
                            value={formData.roomTypeId}
                            onValueChange={(value) => setFormData({ ...formData, roomTypeId: value })}
                            required
                        >
                            <SelectTrigger className="rounded-xl">
                                <SelectValue placeholder="Chọn loại phòng" />
                            </SelectTrigger>
                            <SelectContent>
                                {roomTypes.map((type) => (
                                    <SelectItem key={type.id} value={type.id}>
                                        {type.name} - {new Intl.NumberFormat('vi-VN').format(type.basePrice)}đ
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Ngày nhận phòng</Label>
                            <Input
                                type="date"
                                className="rounded-xl"
                                value={formData.checkInDate}
                                onChange={(e) => setFormData({ ...formData, checkInDate: e.target.value })}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Ngày trả phòng</Label>
                            <Input
                                type="date"
                                className="rounded-xl"
                                value={formData.checkOutDate}
                                onChange={(e) => setFormData({ ...formData, checkOutDate: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
                            Hủy bỏ
                        </Button>
                        <Button type="submit" disabled={loading} className="rounded-xl bg-orange-600 hover:bg-orange-700">
                            {loading ? "Đang xử lý..." : "Xác nhận Check-in"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
