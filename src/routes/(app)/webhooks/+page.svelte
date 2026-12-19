<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { toast } from 'svelte-sonner';
	import { webhooksApi, type CreatedWebhookEndpoint } from '$lib/api/webhooks';
	import type { WebhookEndpoint, WebhookDelivery } from '$lib/types';
	import { Webhook, Plus, RefreshCw, Trash2, Copy, ShieldCheck, Eye } from '@lucide/svelte';

	let endpoints = $state<WebhookEndpoint[]>([]);
	let deliveries = $state<WebhookDelivery[]>([]);
	let isLoading = $state(true);
	let isCreateOpen = $state(false);
	let isSecretOpen = $state(false);
	let createdSecretInfo = $state<CreatedWebhookEndpoint | null>(null);
	let selectedDelivery = $state<WebhookDelivery | null>(null);
	let isPayloadOpen = $state(false);

	let targetUrl = $state('');
	let subscribePaymentSuccess = $state(true);
	let subscribeInvoiceExpired = $state(true);
	let isSubmitting = $state(false);

	const computedEvents = $derived.by(() => {
		const ev: string[] = [];
		if (subscribePaymentSuccess) ev.push('payment.success');
		if (subscribeInvoiceExpired) ev.push('invoice.expired');
		return ev.join(',');
	});

	function formatDate(dateStr: string): string {
		if (!dateStr) return '-';
		return new Date(dateStr).toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	async function loadWebhooks() {
		isLoading = true;
		try {
			const [epList, delList] = await Promise.all([
				webhooksApi.listEndpoints(),
				webhooksApi.listDeliveries(50, 0)
			]);
			endpoints = epList;
			deliveries = delList;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat Webhook', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	async function handleRegisterEndpoint(e: SubmitEvent) {
		e.preventDefault();
		if (!targetUrl) return;

		if (!subscribePaymentSuccess && !subscribeInvoiceExpired) {
			toast.error('Pilih Minimal Satu Event', {
				description: 'Silakan centang setidaknya satu event notifikasi di bawah.'
			});
			return;
		}

		isSubmitting = true;
		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const res: any = await webhooksApi.registerEndpoint(targetUrl, computedEvents);
			createdSecretInfo = {
				...res,
				secret: res?.secret || res?.data?.secret || ''
			};
			isCreateOpen = false;
			isSecretOpen = true;
			targetUrl = '';
			await loadWebhooks();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Mendaftarkan Webhook', { description: err?.message });
		} finally {
			isSubmitting = false;
		}
	}

	async function deleteEndpoint(id: string) {
		if (!confirm('Hapus webhook target ini?')) return;
		try {
			await webhooksApi.deleteEndpoint(id);
			toast.success('Webhook Dihapus');
			await loadWebhooks();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Menghapus', { description: err?.message });
		}
	}

	function copyToClipboard(text: string, label: string) {
		navigator.clipboard.writeText(text);
		toast.success('Disalin', { description: `${label} disalin ke clipboard.` });
	}

	onMount(() => {
		loadWebhooks();
	});
</script>

<Header title="Kelola Webhook & Outbox" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Integrasi Webhook Outbox</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Kirim callback HTTP real-time ber-signature HMAC-SHA256 ke server/aplikasi Anda saat
				pembayaran berhasil.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={loadWebhooks}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button size="sm" onclick={() => (isCreateOpen = true)} class="gap-1.5">
				<Plus class="h-3.5 w-3.5" />
				<span>Daftarkan Endpoint</span>
			</Button>
		</div>
	</div>

	<!-- Registered Endpoints Section -->
	<Card.Root class="border-border/60">
		<Card.Header class="pb-3">
			<Card.Title class="text-base font-semibold">Endpoint Webhook Terdaftar</Card.Title>
			<Card.Description class="text-xs"
				>Daftar URL yang akan menerima event pembayaran</Card.Description
			>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row class="hover:bg-transparent">
						<Table.Head>URL Endpoint</Table.Head>
						<Table.Head>Event Langganan</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Terdaftar</Table.Head>
						<Table.Head class="text-right">Aksi</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#if endpoints.length > 0}
						{#each endpoints as ep (ep.id)}
							<Table.Row class="transition-colors hover:bg-muted/40">
								<Table.Cell class="font-mono text-xs font-medium">
									<div class="flex items-center gap-2">
										<Webhook class="h-3.5 w-3.5 shrink-0 text-primary" />
										<span class="max-w-[320px] truncate">{ep.url}</span>
									</div>
								</Table.Cell>

								<Table.Cell class="text-xs">
									<div class="flex flex-wrap gap-1">
										{#each ep.events.split(',') as evt (evt)}
											<Badge variant="outline" class="py-0 text-[10px]">{evt}</Badge>
										{/each}
									</div>
								</Table.Cell>

								<Table.Cell>
									<Badge variant={ep.is_active ? 'default' : 'secondary'} class="text-[10px]">
										{ep.is_active ? 'AKTIF' : 'NONAKTIF'}
									</Badge>
								</Table.Cell>

								<Table.Cell class="text-xs text-muted-foreground">
									{formatDate(ep.created_at)}
								</Table.Cell>

								<Table.Cell class="text-right">
									<Button
										variant="ghost"
										size="sm"
										class="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
										onclick={() => deleteEndpoint(ep.id)}
										title="Hapus Endpoint"
									>
										<Trash2 class="h-3.5 w-3.5" />
									</Button>
								</Table.Cell>
							</Table.Row>
						{/each}
					{:else}
						<Table.Row>
							<Table.Cell colspan={5} class="h-24 text-center text-xs text-muted-foreground">
								Belum ada endpoint webhook terdaftar.
							</Table.Cell>
						</Table.Row>
					{/if}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<!-- Outbox Deliveries Log Section -->
	<Card.Root class="border-border/60">
		<Card.Header class="pb-3">
			<Card.Title class="text-base font-semibold">Riwayat Pengiriman Outbox</Card.Title>
			<Card.Description class="text-xs"
				>Log status pengiriman callback webhook dengan percobaan ulang (retry)</Card.Description
			>
		</Card.Header>
		<Card.Content class="p-0">
			<Table.Root>
				<Table.Header>
					<Table.Row class="hover:bg-transparent">
						<Table.Head>Tipe Event</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Percobaan</Table.Head>
						<Table.Head>HTTP Status</Table.Head>
						<Table.Head>Waktu Terkirim</Table.Head>
						<Table.Head class="text-right">Payload</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#if deliveries.length > 0}
						{#each deliveries as del (del.id)}
							<Table.Row class="transition-colors hover:bg-muted/40">
								<Table.Cell class="font-mono text-xs font-semibold">
									{del.event_type}
								</Table.Cell>

								<Table.Cell>
									{#if del.status === 'SUCCESS'}
										<Badge variant="default" class="bg-emerald-600 text-[10px]">SUCCESS</Badge>
									{:else if del.status === 'RETRY'}
										<Badge variant="outline" class="border-amber-300 text-[10px] text-amber-600"
											>RETRY</Badge
										>
									{:else if del.status === 'PENDING'}
										<Badge variant="outline" class="border-blue-300 text-[10px] text-blue-600"
											>PENDING</Badge
										>
									{:else}
										<Badge variant="destructive" class="text-[10px]">{del.status}</Badge>
									{/if}
								</Table.Cell>

								<Table.Cell class="font-mono text-xs">
									#{del.attempt_count}
								</Table.Cell>

								<Table.Cell class="font-mono text-xs">
									{del.last_http_status ? del.last_http_status : '-'}
								</Table.Cell>

								<Table.Cell class="text-xs text-muted-foreground">
									{formatDate(del.delivered_at || del.created_at)}
								</Table.Cell>

								<Table.Cell class="text-right">
									<Button
										variant="ghost"
										size="sm"
										class="h-7 w-7 p-0"
										onclick={() => {
											selectedDelivery = del;
											isPayloadOpen = true;
										}}
										title="Lihat JSON Payload"
									>
										<Eye class="h-3.5 w-3.5" />
									</Button>
								</Table.Cell>
							</Table.Row>
						{/each}
					{:else}
						<Table.Row>
							<Table.Cell colspan={6} class="h-24 text-center text-xs text-muted-foreground">
								Belum ada riwayat pengiriman webhook.
							</Table.Cell>
						</Table.Row>
					{/if}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</main>

<!-- Register Dialog -->
<Dialog.Root bind:open={isCreateOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-base">Daftarkan Webhook Callback</Dialog.Title>
			<Dialog.Description class="text-xs">
				URL eksternal yang akan dipanggil via HTTP POST saat status pembayaran terkonfirmasi.
			</Dialog.Description>
		</Dialog.Header>

		<form onsubmit={handleRegisterEndpoint} class="space-y-4 py-2 text-xs">
			<Field.Root>
				<Field.Label class="font-semibold">Target Callback URL</Field.Label>
				<Input
					type="url"
					placeholder="https://myshop.com/api/payment-webhook"
					bind:value={targetUrl}
					required
					class="mt-1 h-8 font-mono text-xs"
				/>
			</Field.Root>

			<Field.Root>
				<div class="flex items-center justify-between">
					<Field.Label class="font-semibold">Event Notifikasi yang Dilanggan</Field.Label>
					<span class="text-[10px] text-muted-foreground">Pilih minimal 1 event</span>
				</div>
				<p class="mt-0.5 mb-2 text-[11px] text-muted-foreground">
					Tentukan jenis kejadian pembayaran yang ingin dikirimkan otomatis ke URL callback Anda:
				</p>

				<div class="space-y-2">
					<!-- Option 1: payment.success -->
					<label
						class="flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-colors {subscribePaymentSuccess
							? 'border-primary/60 bg-primary/5'
							: 'hover:bg-muted/50'}"
					>
						<input
							type="checkbox"
							bind:checked={subscribePaymentSuccess}
							class="mt-1 h-4 w-4 rounded border-gray-300 text-primary accent-primary focus:ring-primary"
						/>
						<div class="space-y-0.5">
							<div class="flex items-center gap-1.5">
								<span class="text-xs font-semibold text-foreground">Pembayaran Berhasil</span>
								<code
									class="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400"
								>
									payment.success
								</code>
							</div>
							<p class="text-[11px] leading-relaxed text-muted-foreground">
								Dikirim otomatis saat transfer uang pelanggan cocok dan pesanan dinyatakan <strong
									>Lunas (PAID)</strong
								>.
							</p>
						</div>
					</label>

					<!-- Option 2: invoice.expired -->
					<label
						class="flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-colors {subscribeInvoiceExpired
							? 'border-primary/60 bg-primary/5'
							: 'hover:bg-muted/50'}"
					>
						<input
							type="checkbox"
							bind:checked={subscribeInvoiceExpired}
							class="mt-1 h-4 w-4 rounded border-gray-300 text-primary accent-primary focus:ring-primary"
						/>
						<div class="space-y-0.5">
							<div class="flex items-center gap-1.5">
								<span class="text-xs font-semibold text-foreground">Tagihan Kadaluarsa</span>
								<code
									class="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400"
								>
									invoice.expired
								</code>
							</div>
							<p class="text-[11px] leading-relaxed text-muted-foreground">
								Dikirim saat batas waktu invoice habis (15 menit) tanpa pembayaran dari pelanggan.
							</p>
						</div>
					</label>
				</div>
			</Field.Root>

			<Dialog.Footer class="pt-2">
				<Button type="button" variant="outline" size="sm" onclick={() => (isCreateOpen = false)}>
					Batal
				</Button>
				<Button type="submit" size="sm" disabled={isSubmitting}>
					{isSubmitting ? 'Mendaftarkan...' : 'Daftarkan Webhook'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<!-- Secret Display Dialog -->
<Dialog.Root bind:open={isSecretOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-1.5 text-base text-emerald-600">
				<ShieldCheck class="h-4 w-4" />
				<span>Webhook Berhasil Didaftarkan!</span>
			</Dialog.Title>
			<Dialog.Description class="text-xs">
				Simpan secret signing key ini sekarang. Kunci ini hanya ditampilkan satu kali!
			</Dialog.Description>
		</Dialog.Header>

		{#if createdSecretInfo}
			<div class="space-y-3 py-2 text-xs">
				<div class="rounded-lg border bg-muted p-3 font-mono text-xs break-all select-all">
					{createdSecretInfo.secret}
				</div>

				<p class="text-[11px] leading-relaxed text-muted-foreground">
					Kunci ini digunakan untuk memvalidasi tanda tangan HMAC-SHA256 pada header <code
						>X-Payment-Signature</code
					>.
				</p>
			</div>

			<Dialog.Footer>
				<Button
					size="sm"
					class="gap-1.5"
					onclick={() => {
						copyToClipboard(createdSecretInfo?.secret || '', 'Webhook Secret');
						isSecretOpen = false;
					}}
				>
					<Copy class="h-3.5 w-3.5" />
					<span>Salin & Tutup</span>
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- Payload Dialog -->
<Dialog.Root bind:open={isPayloadOpen}>
	<Dialog.Content class="max-w-lg">
		{#if selectedDelivery}
			<Dialog.Header>
				<Dialog.Title class="text-base">Payload Webhook</Dialog.Title>
				<Dialog.Description class="text-xs">
					Event ID: {selectedDelivery.event_id}
				</Dialog.Description>
			</Dialog.Header>

			<div class="py-2">
				<pre
					class="max-h-72 overflow-x-auto rounded-md bg-muted p-3 font-mono text-[11px] whitespace-pre-wrap">
					{selectedDelivery.payload}
				</pre>
			</div>

			<Dialog.Footer>
				<Button size="sm" onclick={() => (isPayloadOpen = false)}>Tutup</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
