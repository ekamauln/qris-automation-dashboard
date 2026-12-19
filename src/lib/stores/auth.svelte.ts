import { getToken, setToken, clearToken } from '$lib/api/client';
import { authApi } from '$lib/api/auth';
import type { User } from '$lib/types';

const isBrowser = typeof window !== 'undefined';

class AuthState {
	token = $state<string | null>(null);
	user = $state<User | null>(null);
	isInitialized = $state(false);

	get isAuthenticated() {
		return !!this.token;
	}

	constructor() {
		if (isBrowser) {
			this.init();
		}
	}

	init() {
		this.token = getToken();
		const savedUser = localStorage.getItem('auth_user');
		if (savedUser) {
			try {
				this.user = JSON.parse(savedUser);
			} catch {
				this.user = null;
			}
		}
		this.isInitialized = true;
	}

	async login(email: string, pass: string) {
		const res = await authApi.login(email, pass);
		this.token = res.token;
		this.user = res.user;
		setToken(res.token);
		localStorage.setItem('auth_user', JSON.stringify(res.user));
		return res;
	}

	logout() {
		this.token = null;
		this.user = null;
		clearToken();
	}
}

export const authStore = new AuthState();
