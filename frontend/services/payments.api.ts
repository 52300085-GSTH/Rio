import { api } from "./api";

export const paymentsApi = {
  /**
   * Mock confirm a payment for demo purposes
   */
  mockConfirm: async (bookingId: string) => {
    const response = await api.post(`/payments/${bookingId}/mock-confirm`);
    return response.data;
  },
};
