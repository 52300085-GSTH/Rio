import { api } from './api';

export interface RevenueStats {
  overview: {
    totalRevenue: number;
    totalServiceRevenue: number;
    totalRoomRevenue: number;
    bookingCount: number;
  };
  roomTypeChartData: {
    name: string;
    value: number;
  }[];
  revenueTrend: {
    date: string;
    revenue: number;
  }[];
}

export const analyticsApi = {
  getRevenueStats: async (): Promise<RevenueStats> => {
    const response = await api.get('/analytics/revenue');
    return response.data;
  },
};
