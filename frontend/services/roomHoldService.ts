// frontend/services/roomHoldService.ts

const API = 'http://localhost:3000';

export const createHold = async (
  userId: string,
  roomId: string,
  checkInDate: string,
  checkOutDate: string
) => {
  const res = await fetch(`${API}/room-holds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId, roomId, checkInDate, checkOutDate }),
  });

  if (!res.ok) throw new Error('Hold failed');

  return res.json();
};

export const getAvailability = async (roomId: string, date: string) => {
  const res = await fetch(
    `${API}/room-holds/rooms/${roomId}/availability?date=${date}`
  );

  return res.json();
};