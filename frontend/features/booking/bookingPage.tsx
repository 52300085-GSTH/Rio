"use client";

import { useEffect, useState } from "react";

type Room = {
  roomId: string;
  roomNumber: string;
  status: "AVAILABLE" | "LOCKED" | "BOOKED";
  lockedByUserId?: string | null;
  expiryTime?: string | null;
};

export default function BookingPage() {
  const [checkInDate, setCheckInDate] = useState<string>("");
  const [checkOutDate, setCheckOutDate] = useState<string>("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);
  const [now, setNow] = useState<number>(Date.now());
  const currentUserId = "1";

  const fetchRoomStatus = async () => {
    if (!checkInDate || !checkOutDate) return;

    const res = await fetch("http://localhost:3001/room-holds/room-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ checkInDate, checkOutDate }),
    });

    const data = await res.json();
    setRooms(data);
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
    const refresh = window.setInterval(() => fetchRoomStatus(), 15000);
    return () => window.clearInterval(refresh);
  }, [checkInDate, checkOutDate]);

  const handleSelectRoom = async (room: Room) => {
    await fetch("http://localhost:3001/room-holds", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: 1,
        roomId: room.roomId,
        checkInDate,
        checkOutDate,
      }),
    });

    setSelectedRooms((prev) => [...prev, room.roomId]);
    fetchRoomStatus();
  };

  const getRemaining = (expiryTime?: string | null) => {
    if (!expiryTime) return 0;
    return Math.max(0, Math.floor((new Date(expiryTime).getTime() - now) / 1000));
  };

  const formatRemaining = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Đặt phòng</h2>

      {/* DATE PICKER */}
      <input type="date" onChange={(e) => setCheckInDate(e.target.value)} />
      <input type="date" onChange={(e) => setCheckOutDate(e.target.value)} />

      {/* ROOM LIST */}
      <div style={{ marginTop: 20 }}>
        {rooms.map((room) => {
          const isSelected = selectedRooms.includes(room.roomId);
          const isLockedByCurrentUser =
            room.status === "LOCKED" && room.lockedByUserId === currentUserId;
          const isLockedByOther =
            room.status === "LOCKED" && !isLockedByCurrentUser;
          const remainingSeconds = getRemaining(room.expiryTime);

          let background = "#ffffff";
          if (room.status === "BOOKED") background = "#d1d5db";
          else if (isLockedByOther) background = "#e5e7eb";
          else if (room.status === "LOCKED") background = "#fef3c7";
          else if (isSelected) background = "#16a34a";

          return (
            <button
              key={room.roomId}
              onClick={() => handleSelectRoom(room)}
              disabled={room.status === "BOOKED" || isLockedByOther}
              title={isLockedByOther ? "Đang được giữ bởi người khác" : undefined}
              style={{
                margin: 10,
                padding: 15,
                borderRadius: 8,
                minWidth: 120,
                opacity: room.status === "BOOKED" || isLockedByOther ? 0.75 : 1,
                background,
                border:
                  room.status === "AVAILABLE"
                    ? "1px solid #16a34a"
                    : room.status === "LOCKED"
                    ? "1px solid #f59e0b"
                    : "1px solid #9ca3af",
                color: isSelected ? "#ffffff" : "#111827",
                cursor: room.status === "BOOKED" || isLockedByOther ? "not-allowed" : "pointer",
              }}
            >
              {room.roomNumber}
              {isLockedByCurrentUser && remainingSeconds > 0 && (
                <div style={{ fontSize: 12, marginTop: 6 }}>
                  Giữ chỗ còn: {formatRemaining(remainingSeconds)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}