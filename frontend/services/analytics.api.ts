import { api } from './api';

export interface RevenueStats {
  overview: {
    totalRevenue: number;
    totalServiceRevenue: number;
    totalRoomRevenue: number;
    bookingCount: number;
    roomNightsSold: number;
    occupancyRate: number;
    adr: number;
    revPar: number;
    comparisons: {
      revenueGrowth: number;
      bookingGrowth: number;
      serviceGrowth: number;
      roomGrowth: number;
      occupancyGrowth: number;
      adrGrowth: number;
      revParGrowth: number;
    };
  };
  roomTypeChartData: {
    name: string;
    value: number;
  }[];
  sourceChartData: {
    name: string;
    value: number;
  }[];
  performanceTrend: {
    date: string;
    revenue: number;
    bookings: number;
  }[];
  period: {
    start: string;
    end: string;
    days: number;
  };
}

export const analyticsApi = {
  getRevenueStats: async (range: number = 30, startDate?: string, endDate?: string): Promise<RevenueStats> => {
    let url = `/analytics/revenue?range=${range}`;
    if (startDate && endDate) {
      url = `/analytics/revenue?startDate=${startDate}&endDate=${endDate}`;
    }
    const response = await api.get(url);
    return response.data;
  },
};
