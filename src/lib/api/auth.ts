import { request } from './client';
import type { User, APIKey, CreatedAPIKey } from '$lib/types';

export interface LoginResult {
	token: string;
	expires_at: string;
	user: User;
}

export const authApi = {
	async login(email: string, password: string): Promise<LoginResult> {
		return request<LoginResult>('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		});
	},

	async listApiKeys(): Promise<APIKey[]> {
		return request<APIKey[]>('/admin/api-keys');
	},

	async createApiKey(name: string, scope = 'all'): Promise<CreatedAPIKey> {
		return request<CreatedAPIKey>('/admin/api-keys', {
			method: 'POST',
			body: JSON.stringify({ name, scope })
		});
	},

	async revokeApiKey(id: string): Promise<void> {
		return request<void>(`/admin/api-keys/${id}`, {
			method: 'DELETE'
		});
	}
};
