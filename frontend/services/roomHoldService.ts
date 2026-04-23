import { api } from "./api";

export type BookingRoomStatus = "AVAILABLE" | "LOCKED" | "BOOKED" | "HOLDING";

export interface RoomStatusDto {
  roomId: string;
  roomNumber: string;
  status: BookingRoomStatus;
  lockedByUserId?: string | null;
  expiryTime?: string | null;
  bookingId?: string | null;
}

export interface DashboardStatsDto {
  totalRooms: number;
  availableRooms: number;
  lockedRooms: number;
}

export const roomHoldService = {
  createHold: async (
    userId: string,
    roomId: string,
    checkInDate: string,
    checkOutDate: string
  ) => {
    const response = await api.post("/room-holds", {
      userId,
      roomId,
      checkInDate,
      checkOutDate,
    });
    return response.data;
  },

  getRoomStatus: async (
    checkInDate: string,
    checkOutDate: string
  ): Promise<RoomStatusDto[]> => {
    const response = await api.post<RoomStatusDto[]>("/room-holds/room-status", {
      checkInDate,
      checkOutDate,
    });
    return response.data;
  },

  getDashboardStats: async (): Promise<DashboardStatsDto> => {
    const response = await api.get<DashboardStatsDto>(
      "/room-holds/admin/dashboard-stats"
    );
    return response.data;
  },

  forceUnlockRoom: async (roomId: string) => {
    const response = await api.post(`/room-holds/admin/rooms/${roomId}/force-unlock`);
    return response.data;
  },
};