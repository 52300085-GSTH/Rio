"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { roomHoldService, RoomStatusDto } from "@/services/roomHoldService";
import { useAuthStore } from "@/stores/auth.store";

export default function BookingPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [checkInDate, setCheckInDate] = useState<string>("");
  const [checkOutDate, setCheckOutDate] = useState<string>("");
  const [rooms, setRooms] = useState<RoomStatusDto[]>([]);
  const [now, setNow] = useState<number>(Date.now());
  const [isLoading, setIsLoading] = useState(false);

  const currentUserId = user?.id ?? "";

  const fetchRoomStatus = async () => {
    if (!checkInDate || !checkOutDate) return;
    setIsLoading(true);
    try {
      const data = await roomHoldService.getRoomStatus(checkInDate, checkOutDate);
      setRooms(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomStatus();
  }, [checkInDate, checkOutDate]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!checkInDate || !checkOutDate) return;
    const refresh = window.setInterval(() => fetchRoomStatus(), 5000);
    return () => window.clearInterval(refresh);
  }, [checkInDate, checkOutDate]);

  const handleSelectRoom = async (room: RoomStatusDto) => {
    if (!isAuthenticated || !user) {
      toast.error("Vui long dang nhap de giu phong");
      return;
    }

    try {
      await roomHoldService.createHold(
        user.id,
        room.roomId,
        checkInDate,
        checkOutDate
      );
      toast.success(`Da giu phong ${room.roomNumber} trong 10 phut`);
      fetchRoomStatus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Khong the giu phong");
    }
  };

  const getRemaining = (expiryTime?: string | null) => {
    if (!expiryTime) return 0;
    return Math.max(
      0,
      Math.floor((new Date(expiryTime).getTime() - now) / 1000)
    );
  };

  const formatRemaining = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const myHold = useMemo(
    () => rooms.find((room) => room.lockedByUserId === currentUserId),
    [rooms, currentUserId]
  );

  const myHoldRemaining = getRemaining(myHold?.expiryTime);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Dat phong theo thoi gian thuc</h2>
        <p className="text-sm text-muted-foreground">
          Click vao phong de tao hold 10 phut truoc khi thanh toan.
        </p>
      </div>

      {myHold && myHoldRemaining > 0 && (
        <div className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm">
          Ban co <strong>{formatRemaining(myHoldRemaining)}</strong> de hoan tat
          thanh toan cho phong {myHold.roomNumber}.
        </div>
      )}

      <div className="flex gap-3">
        <input
          className="border rounded px-3 py-2"
          type="date"
          value={checkInDate}
          onChange={(e) => setCheckInDate(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2"
          type="date"
          value={checkOutDate}
          onChange={(e) => setCheckOutDate(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {rooms.map((room) => {
          const isLockedByCurrentUser =
            room.status === "LOCKED" && room.lockedByUserId === currentUserId;
          const isLockedByOther =
            room.status === "LOCKED" && !isLockedByCurrentUser;
          const remainingSeconds = getRemaining(room.expiryTime);

          let className = "border-green-500 bg-green-50";
          let label = "Trong";

          if (room.status === "BOOKED") {
            className = "border-slate-400 bg-slate-200";
            label = "Da dat";
          } else if (isLockedByOther) {
            className = "border-slate-400 bg-slate-300";
            label = "Dang co nguoi chon";
          } else if (room.status === "LOCKED") {
            className = "border-yellow-500 bg-yellow-100";
            label = "Dang giu";
          }

          return (
            <button
              key={room.roomId}
              onClick={() => handleSelectRoom(room)}
              disabled={room.status === "BOOKED" || isLockedByOther}
              className={`rounded-lg border p-3 text-left ${className} disabled:cursor-not-allowed`}
            >
              <div className="font-semibold">Phong {room.roomNumber}</div>
              <div className="text-xs mt-1">{label}</div>
              {isLockedByCurrentUser && remainingSeconds > 0 && (
                <div className="text-xs mt-1">
                  Con lai: {formatRemaining(remainingSeconds)}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {isLoading && <p className="text-xs text-muted-foreground">Dang cap nhat...</p>}
    </div>
  );
}