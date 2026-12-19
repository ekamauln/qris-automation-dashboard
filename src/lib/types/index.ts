export type InvoiceStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'LATE_PAYMENT_REVIEW';

export interface QRISProfile {
	id: string;
	name: string;
	merchant_label: string;
	nmid?: string;
	qr_payload?: string;
	image_path: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface Invoice {
	id: string;
	invoice_number: string;
	external_id?: string;
	qris_profile_id: string;
	qris_profile?: QRISProfile;
	base_amount: number;
	unique_code: number;
	total_amount: number;
	currency: string;
	description?: string;
	status: InvoiceStatus;
	qr_image_url: string;
	expired_at: string;
	paid_at?: string;
	paid_event_id?: string;
	idempotency_key?: string;
	created_at: string;
	updated_at: string;
}

export type EventProcessingStatus =
	| 'RECEIVED'
	| 'MATCHED'
	| 'UNMATCHED'
	| 'AMBIGUOUS'
	| 'LATE_PAYMENT_REVIEW'
	| 'REJECTED'
	| 'DUPLICATE';

export interface PaymentEvent {
	id: string;
	device_id: string;
	device?: AndroidDevice;
	device_event_id: string;
	source_package: string;
	event_type: string;
	amount: number;
	currency: string;
	transaction_reference?: string;
	occurred_at: string;
	received_at: string;
	parser_id: string;
	parser_version: string;
	confidence: number;
	processing_status: EventProcessingStatus;
	payload_hash: string;
	redacted_metadata?: string;
	created_at: string;
	updated_at: string;
}

export interface AndroidDevice {
	id: string;
	name: string;
	platform: string;
	app_version?: string;
	last_seen_at: string;
	notification_access_enabled: boolean;
	status: 'ACTIVE' | 'REVOKED' | 'OFFLINE';
	revoked_at?: string;
	created_at: string;
	updated_at: string;
}

export interface DevicePairingCode {
	id: string;
	code: string;
	device_name: string;
	expires_at: string;
	used_at?: string;
	created_at: string;
}

export interface WebhookEndpoint {
	id: string;
	url: string;
	events: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface WebhookDelivery {
	id: string;
	event_id: string;
	event_type: string;
	endpoint_id: string;
	endpoint?: WebhookEndpoint;
	invoice_id: string;
	payload: string;
	status: 'PENDING' | 'RETRY' | 'SUCCESS' | 'FAILED' | 'DEAD';
	attempt_count: number;
	next_attempt_at: string;
	last_http_status?: number;
	last_error?: string;
	delivered_at?: string;
	created_at: string;
	updated_at: string;
}

export interface APIKey {
	id: string;
	name: string;
	key_prefix: string;
	scope: string;
	is_active: boolean;
	last_used_at?: string;
	created_at: string;
	updated_at: string;
}

export interface CreatedAPIKey {
	id: string;
	name: string;
	api_key: string;
	scope: string;
	created_at: string;
}

export interface User {
	id: string;
	email: string;
	name: string;
	role: string;
	created_at: string;
}

export interface DashboardSummary {
	total_invoices_today: number;
	total_amount_today: number;
	paid_invoices_today: number;
	paid_amount_today: number;
	pending_invoices: number;
	unmatched_events: number;
	ambiguous_events: number;
	failed_webhooks: number;
	active_devices: number;
}
