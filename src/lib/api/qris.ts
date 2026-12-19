import { request } from './client';
import type { QRISProfile } from '$lib/types';

export const qrisApi = {
	async listProfiles(): Promise<QRISProfile[]> {
		return request<QRISProfile[]>('/admin/qris');
	},

	async getActiveProfile(): Promise<QRISProfile> {
		return request<QRISProfile>('/api/v1/qris');
	},

	async createProfile(data: {
		name: string;
		merchant_label: string;
		nmid?: string;
		qr_payload?: string;
		image_base64?: string;
		image_ext?: string;
	}): Promise<QRISProfile> {
		return request<QRISProfile>('/admin/qris', {
			method: 'POST',
			body: JSON.stringify(data)
		});
	},

	async activateProfile(id: string): Promise<void> {
		return request<void>(`/admin/qris/${id}/activate`, {
			method: 'PUT'
		});
	}
};
