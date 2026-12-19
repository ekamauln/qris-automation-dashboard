import { request } from './client';
import type { WebhookEndpoint, WebhookDelivery } from '$lib/types';

export interface CreatedWebhookEndpoint {
	id: string;
	url: string;
	events: string;
	is_active: boolean;
	secret: string;
	created_at: string;
}

export const webhooksApi = {
	async listEndpoints(): Promise<WebhookEndpoint[]> {
		return request<WebhookEndpoint[]>('/admin/webhooks');
	},

	async registerEndpoint(url: string, events = 'payment.success'): Promise<CreatedWebhookEndpoint> {
		return request<CreatedWebhookEndpoint>('/admin/webhooks', {
			method: 'POST',
			body: JSON.stringify({ url, events })
		});
	},

	async deleteEndpoint(id: string): Promise<void> {
		return request<void>(`/admin/webhooks/${id}`, {
			method: 'DELETE'
		});
	},

	async listDeliveries(limit = 50, offset = 0): Promise<WebhookDelivery[]> {
		const params = new URLSearchParams();
		params.set('limit', limit.toString());
		params.set('offset', offset.toString());

		return request<WebhookDelivery[]>(`/admin/webhooks/deliveries?${params.toString()}`);
	}
};
