import { request } from './client';
import type { AndroidDevice, DevicePairingCode } from '$lib/types';

export const devicesApi = {
	async listDevices(): Promise<AndroidDevice[]> {
		return request<AndroidDevice[]>('/admin/devices');
	},

	async generatePairingCode(deviceName: string): Promise<DevicePairingCode> {
		return request<DevicePairingCode>('/admin/devices/pairing-code', {
			method: 'POST',
			body: JSON.stringify({ device_name: deviceName })
		});
	},

	async revokeDevice(id: string): Promise<void> {
		return request<void>(`/admin/devices/${id}/revoke`, {
			method: 'POST'
		});
	}
};
