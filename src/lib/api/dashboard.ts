import { request } from './client';
import type { DashboardSummary } from '$lib/types';

export const dashboardApi = {
	async getSummary(): Promise<DashboardSummary> {
		return request<DashboardSummary>('/dashboard/summary');
	}
};
