
import { useEffect, useState } from "react";

type Room = {
  roomId: string;
  roomNumber: string;
  status: "AVAILABLE" | "LOCKED" | "BOOKED";
};

export default function BookingPage() {
  const [checkInDate, setCheckInDate] = useState<string>("");
  const [checkOutDate, setCheckOutDate] = useState<string>("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);

  // 🔥 gọi API
  const fetchRoomStatus = async () => {
    if (!checkInDate || !checkOutDate) return;

    const res = await fetch("http://localhost:3000/room-holds/room-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ checkInDate, checkOutDate }),
    });

    const data = await res.json();
    setRooms(data);
  };

  // auto gọi khi chọn ngày
  useEffect(() => {
    fetchRoomStatus();
  }, [checkInDate, checkOutDate]);

  // 🔥 chọn phòng
  const handleSelectRoom = async (room: Room) => {
    await fetch("http://localhost:3000/room-holds", {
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

          return (
            <button
              key={room.roomId}
              onClick={() => handleSelectRoom(room)}
              disabled={room.status === "BOOKED"}
              style={{
                margin: 10,
                padding: 15,
                opacity: room.status === "LOCKED" ? 0.4 : 1,
                background:
                  room.status === "BOOKED"
                    ? "gray"
                    : isSelected
                    ? "green"
                    : "white",
              }}
            >
              {room.roomNumber}
            </button>
          );
        })}
      </div>
    </div>
  );
}