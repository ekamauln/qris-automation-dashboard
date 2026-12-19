<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import { toast } from 'svelte-sonner';
	import { eventsApi } from '$lib/api/events';
	import { invoicesApi } from '$lib/api/invoices';
	import type { PaymentEvent, Invoice } from '$lib/types';
	import {
		ShieldAlert,
		CheckCircle2,
		XCircle,
		RefreshCw,
		HelpCircle,
		ArrowRight,
		Clock
	} from '@lucide/svelte';

	let reviewEvents = $state<PaymentEvent[]>([]);
	let pendingInvoices = $state<Invoice[]>([]);
	let selectedEvent = $state<PaymentEvent | null>(null);
	let selectedInvoiceId = $state('');
	let reviewReason = $state('');
	let reviewNotes = $state('');
	let isReviewOpen = $state(false);
	let isSubmitting = $state(false);
	let isLoading = $state(true);

	function formatRupiah(amount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			maximumFractionDigits: 0
		}).format(amount);
	}

	function formatDate(dateStr: string): string {
		if (!dateStr) return '-';
		return new Date(dateStr).toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	async function loadReviewQueue() {
		isLoading = true;
		try {
			const [unmatched, ambiguous, late, invoices] = await Promise.all([
				eventsApi.listEvents('UNMATCHED', 50, 0),
				eventsApi.listEvents('AMBIGUOUS', 50, 0),
				eventsApi.listEvents('LATE_PAYMENT_REVIEW', 50, 0),
				invoicesApi.listInvoices(undefined, 100, 0)
			]);
			reviewEvents = [...unmatched, ...ambiguous, ...late];
			pendingInvoices = invoices;
		} catch (err: any) {
			toast.error('Gagal Memuat Antrean Review', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	function openReviewModal(evt: PaymentEvent) {
		selectedEvent = evt;
		selectedInvoiceId = '';
		reviewReason = 'Verifikasi manual mutasi perbankan oleh admin';
		reviewNotes = '';

		// Pre-select if there is an invoice with exact amount
		const exactMatch = pendingInvoices.find((i) => i.total_amount === evt.amount);
		if (exactMatch) {
			selectedInvoiceId = exactMatch.id;
		}

		isReviewOpen = true;
	}

	async function handleReviewAction(action: 'CONFIRM' | 'REJECT') {
		if (!selectedEvent) return;

		if (action === 'CONFIRM' && !selectedInvoiceId) {
			toast.error('Pilih Invoice', { description: 'Anda harus memilih tagihan invoice yang cocok.' });
			return;
		}

		if (!reviewReason) {
			toast.error('Alasan Diperlukan', { description: 'Masukkan alasan pemeriksaan manual untuk catatan audit.' });
			return;
		}

		isSubmitting = true;
		try {
			await eventsApi.reviewEvent(
				selectedEvent.id,
				action,
				reviewReason,
				action === 'CONFIRM' ? selectedInvoiceId : undefined,
				reviewNotes || undefined
			);

			toast.success(action === 'CONFIRM' ? 'Pembayaran Berhasil Dikonfirmasi' : 'Event Telah Ditolak', {
				description: `Tindakan untuk event ${selectedEvent.id} telah dicatat dalam audit trail.`
			});

			isReviewOpen = false;
			await loadReviewQueue();
		} catch (err: any) {
			toast.error('Gagal Memproses Review', { description: err?.message });
		} finally {
			isSubmitting = false;
		}
	}

	onMount(() => {
		loadReviewQueue();
	});
</script>

<Header title="Antrean Review Pembayaran" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Antrean Review Manual (Manual Reconciliation)</h2>
			<p class="text-muted-foreground text-xs sm:text-sm">
				Notifikasi yang tidak cocok otomatis, ambigu (lebih dari satu kandidat), atau datang terlambat setelah invoice kedaluwarsa.
			</p>
		</div>

		<Button variant="outline" size="sm" onclick={loadReviewQueue} disabled={isLoading} class="gap-1.5 self-start sm:self-auto">
			<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
			<span>Perbarui</span>
		</Button>
	</div>

	<!-- Review Items -->
	{#if reviewEvents.length > 0}
		<div class="grid gap-4">
			{#each reviewEvents as evt (evt.id)}
				<Card.Root class="border-border/60 p-4">
					<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div class="space-y-1.5">
							<div class="flex items-center gap-2">
								<span class="text-base font-bold text-primary">{formatRupiah(evt.amount)}</span>
								<Badge variant="outline" class="font-mono text-[10px]">{evt.source_package}</Badge>
								{#if evt.processing_status === 'AMBIGUOUS'}
									<Badge variant="outline" class="text-amber-600 border-amber-300 text-[10px]">AMBIGUOUS (Multiple Candidates)</Badge>
								{:else if evt.processing_status === 'LATE_PAYMENT_REVIEW'}
									<Badge variant="outline" class="text-purple-600 border-purple-300 text-[10px]">LATE PAYMENT</Badge>
								{:else}
									<Badge variant="secondary" class="text-[10px]">UNMATCHED</Badge>
								{/if}
							</div>
							<p class="text-muted-foreground text-xs">
								Waktu Transaksi: {formatDate(evt.occurred_at)} • Diterima: {formatDate(evt.received_at)} • Device: {evt.device?.name || 'Android'}
							</p>
							{#if evt.transaction_reference}
								<p class="text-muted-foreground text-xs font-mono">
									Ref Transaksi Bank: {evt.transaction_reference}
								</p>
							{/if}
						</div>

						<div class="flex items-center gap-2">
							<Button size="sm" class="gap-1.5 text-xs" onclick={() => openReviewModal(evt)}>
								<span>Periksa & Tindak Lanjut</span>
								<ArrowRight class="h-3.5 w-3.5" />
							</Button>
						</div>
					</div>
				</Card.Root>
			{/each}
		</div>
	{:else}
		<div class="rounded-xl border border-dashed p-12 text-center">
			<CheckCircle2 class="text-emerald-500 mx-auto h-12 w-12 mb-3" />
			<h3 class="text-base font-semibold">Semua Pembayaran Beres!</h3>
			<p class="text-muted-foreground mt-1 text-xs max-w-sm mx-auto">
				Tidak ada transaksi yang ambigu, terlambat, atau tidak cocok saat ini.
			</p>
		</div>
	{/if}
</main>

<!-- Review Modal -->
<Dialog.Root bind:open={isReviewOpen}>
	<Dialog.Content class="max-w-xl">
		{#if selectedEvent}
			<Dialog.Header>
				<Dialog.Title class="text-base flex items-center gap-2">
					<ShieldAlert class="h-4 w-4 text-amber-500" />
					<span>Pemeriksaan Pembayaran Manual</span>
				</Dialog.Title>
				<Dialog.Description class="text-xs">
					Pilih invoice yang sesuai dengan nominal event untuk mencocokkan secara manual.
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-4 py-2 text-xs">
				<!-- Event Overview Box -->
				<div class="bg-muted/40 p-3 rounded-lg border space-y-1">
					<div class="flex justify-between font-bold text-sm">
						<span>Nominal Notifikasi:</span>
						<span class="text-primary">{formatRupiah(selectedEvent.amount)}</span>
					</div>
					<div class="flex justify-between text-muted-foreground">
						<span>Sumber Aplikasi:</span>
						<span>{selectedEvent.source_package}</span>
					</div>
					<div class="flex justify-between text-muted-foreground">
						<span>Waktu:</span>
						<span>{formatDate(selectedEvent.occurred_at)}</span>
					</div>
				</div>

				<!-- Target Invoice Selection -->
				<Field.Root>
					<Field.Label class="font-semibold">Pilih Invoice Target</Field.Label>
					<select
						bind:value={selectedInvoiceId}
						class="border-input bg-background w-full rounded-md border p-2 text-xs"
					>
						<option value="">-- Pilih Invoice --</option>
						{#each pendingInvoices as inv (inv.id)}
							<option value={inv.id}>
								{inv.invoice_number} ({formatRupiah(inv.total_amount)}) - {inv.status} - {inv.external_id || inv.description || 'No desc'}
							</option>
						{/each}
					</select>
				</Field.Root>

				<!-- Review Reason -->
				<Field.Root>
					<Field.Label class="font-semibold">Alasan Verifikasi (Untuk Audit Log)</Field.Label>
					<Input
						placeholder="Contoh: Cocok dengan mutasi rekening koran BCA pukul 10:15"
						bind:value={reviewReason}
						required
						class="h-8 text-xs"
					/>
				</Field.Root>

				<!-- Optional Notes -->
				<Field.Root>
					<Field.Label class="font-semibold">Catatan Tambahan (Opsional)</Field.Label>
					<Textarea
						placeholder="Nomor referensi atau catatan investigasi..."
						bind:value={reviewNotes}
						class="text-xs h-16"
					/>
				</Field.Root>
			</div>

			<Dialog.Footer class="flex items-center justify-between pt-2">
				<Button
					variant="destructive"
					size="sm"
					class="gap-1 text-xs"
					disabled={isSubmitting}
					onclick={() => handleReviewAction('REJECT')}
				>
					<XCircle class="h-3.5 w-3.5" />
					<span>Tolak Event</span>
				</Button>

				<div class="flex items-center gap-2">
					<Button variant="outline" size="sm" onclick={() => (isReviewOpen = false)} disabled={isSubmitting}>
						Batal
					</Button>
					<Button
						size="sm"
						class="gap-1 bg-emerald-600 hover:bg-emerald-700 text-xs"
						disabled={isSubmitting}
						onclick={() => handleReviewAction('CONFIRM')}
					>
						<CheckCircle2 class="h-3.5 w-3.5" />
						<span>Konfirmasi PAID</span>
					</Button>
				</div>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
