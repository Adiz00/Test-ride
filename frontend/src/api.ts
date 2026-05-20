import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from './app/store';

export interface AdminStatsResponse {
  totalRides: number;
  avgFare: number;
  ridesPerStatus: Record<string, number>;
  topDrivers: Array<{ driverId: string; name: string; email: string; completedRides: number; totalEarnings: number }>;
}

export interface RideListItem {
  _id: string;
  passenger: { name: string; email: string };
  driver: { name: string; email: string } | null;
  status: string;
  fare: number;
  createdAt: string;
}

export interface AdminRidesResponse {
  data: RideListItem[];
  meta: { page: number; limit: number; total: number };
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: 'http://localhost:4000',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.accessToken;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
    credentials: 'include',
  }),
  endpoints: (build) => ({
    getAdminStats: build.query<AdminStatsResponse, void>({
      query: () => '/admin/stats',
    }),
    getAdminRides: build.query<AdminRidesResponse, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 100 } = {}) => `/admin/rides?page=${page}&limit=${limit}`,
    }),
  }),
});

export const { useGetAdminStatsQuery, useGetAdminRidesQuery } = api;
