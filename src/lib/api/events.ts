import { request } from './client';
import type { PaymentEvent, EventProcessingStatus } from '$lib/types';

export const eventsApi = {
	async listEvents(status?: EventProcessingStatus, limit = 50, offset = 0): Promise<PaymentEvent[]> {
		const params = new URLSearchParams();
		if (status) params.set('status', status);
		params.set('limit', limit.toString());
		params.set('offset', offset.toString());

		return request<PaymentEvent[]>(`/admin/payment-events?${params.toString()}`);
	},

	async reviewEvent(
		id: string,
		action: 'CONFIRM' | 'REJECT',
		reason: string,
		invoiceId?: string,
		notes?: string
	): Promise<void> {
		return request<void>(`/admin/events/${id}/review`, {
			method: 'POST',
			body: JSON.stringify({
				action,
				reason,
				invoice_id: invoiceId,
				notes
			})
		});
	}
};
