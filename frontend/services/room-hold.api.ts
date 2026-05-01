import { api } from "./api";

export interface RoomHold {
  id: string;
  userId: string;
  roomId: string;
  status: 'ACTIVE' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

export const roomHoldsApi = {
  /**
   * Create a room hold
   */
  createHold: async (userId: string, roomId: string): Promise<RoomHold> => {
    const response = await api.post<RoomHold>("/room-holds", {
      userId,
      roomId,
    });
    return response.data;
  },

  /**
   * Check room availability for a specific date
   */
  getRoomAvailability: async (roomId: string, date: string): Promise<{ roomId: string; date: string; status: string }> => {
    const response = await api.get<{ roomId: string; date: string; status: string }>(
      `/room-holds/rooms/${roomId}/availability`,
      { params: { date } }
    );
    return response.data;
  },
};
