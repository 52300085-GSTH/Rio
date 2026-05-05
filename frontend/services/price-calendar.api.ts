import api from './api';

export interface PriceCalendarEntry {
  id: string;
  date: string;
  price: number;
  reason?: string;
  note?: string;
  roomTypeId: string;
}

export const priceCalendarApi = {
  getPrices: async (roomTypeId: string, startDate: string, endDate: string) => {
    const response = await api.get<PriceCalendarEntry[]>(`/price-calendar/${roomTypeId}`, {
      params: { startDate, endDate },
    });
    return response.data;
  },

  updatePrice: async (data: {
    roomTypeId: string;
    date: string;
    price: number;
    reason?: string;
    note?: string;
  }) => {
    const response = await api.post('/price-calendar', data);
    return response.data;
  },

  bulkUpdatePrice: async (data: {
    roomTypeId: string;
    startDate: string;
    endDate: string;
    price: number;
    reason?: string;
  }) => {
    const response = await api.post('/price-calendar/bulk', data);
    return response.data;
  },

  deletePrice: async (roomTypeId: string, date: string) => {
    const response = await api.delete(`/price-calendar/${roomTypeId}/${date}`);
    return response.data;
  },

  bulkDelete: async (roomTypeId: string, startDate: string, endDate: string) => {
    const response = await api.delete(`/price-calendar/${roomTypeId}/range/bulk`, {
      params: { startDate, endDate },
    });
    return response.data;
  },
};
