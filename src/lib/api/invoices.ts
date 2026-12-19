import { request } from './client';
import type { Invoice, InvoiceStatus } from '$lib/types';

export const invoicesApi = {
	async listInvoices(status?: InvoiceStatus, limit = 50, offset = 0): Promise<Invoice[]> {
		const params = new URLSearchParams();
		if (status) params.set('status', status);
		params.set('limit', limit.toString());
		params.set('offset', offset.toString());

		return request<Invoice[]>(`/admin/invoices?${params.toString()}`);
	},

	async getInvoice(id: string): Promise<Invoice> {
		return request<Invoice>(`/api/v1/invoices/${id}`);
	},

	async cancelInvoice(id: string): Promise<Invoice> {
		return request<Invoice>(`/api/v1/invoices/${id}/cancel`, {
			method: 'POST'
		});
	},

	async createInvoice(data: {
		external_id: string;
		amount: number;
		description?: string;
		expires_in?: number;
	}): Promise<Invoice> {
		return request<Invoice>('/api/v1/invoices', {
			method: 'POST',
			body: JSON.stringify(data)
		});
	}
};
