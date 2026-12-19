import { PUBLIC_API_BASE_URL } from '$app/env/public';

const DEFAULT_BASE_URL = PUBLIC_API_BASE_URL || 'http://localhost:8080';

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string,
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		public details?: any
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export function getBaseUrl(): string {
	if (typeof window !== 'undefined') {
		return localStorage.getItem('api_base_url') || DEFAULT_BASE_URL;
	}
	return DEFAULT_BASE_URL;
}

export function setBaseUrl(url: string) {
	if (typeof window !== 'undefined') {
		localStorage.setItem('api_base_url', url);
	}
}

export function getToken(): string | null {
	if (typeof window !== 'undefined') {
		return localStorage.getItem('auth_token');
	}
	return null;
}

export function setToken(token: string) {
	if (typeof window !== 'undefined') {
		localStorage.setItem('auth_token', token);
	}
}

export function clearToken() {
	if (typeof window !== 'undefined') {
		localStorage.removeItem('auth_token');
		localStorage.removeItem('auth_user');
	}
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
	const baseUrl = getBaseUrl();
	const token = getToken();

	const headers = new Headers(options.headers || {});
	if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
		headers.set('Content-Type', 'application/json');
	}
	if (token && !headers.has('Authorization')) {
		headers.set('Authorization', `Bearer ${token}`);
	}

	const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

	let res: Response;
	try {
		res = await fetch(url, { ...options, headers });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
	} catch (err: any) {
		throw new ApiError(0, 'NETWORK_ERROR', err?.message || 'Failed to connect to backend server');
	}

	if (res.status === 401) {
		clearToken();
		if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
			window.location.href = '/login';
		}
	}

	const contentType = res.headers.get('content-type') || '';
	const data = contentType.includes('application/json') ? await res.json() : await res.text();

	if (!res.ok) {
		const message =
			data?.detail || data?.error?.message || data?.title || res.statusText || 'An error occurred';
		const code = data?.error?.code || `HTTP_${res.status}`;
		throw new ApiError(res.status, code, message, data);
	}

	return (data?.data !== undefined ? data.data : data) as T;
}
