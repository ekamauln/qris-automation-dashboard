<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { toast } from 'svelte-sonner';
	import { eventsApi } from '$lib/api/events';
	import type { PaymentEvent, EventProcessingStatus } from '$lib/types';
	import { BellRing, RefreshCw, Eye, Smartphone } from '@lucide/svelte';

	let events = $state<PaymentEvent[]>([]);
	let selectedEvent = $state<PaymentEvent | null>(null);
	let isRawOpen = $state(false);
	let isLoading = $state(true);
	let statusFilter = $state<EventProcessingStatus | 'ALL'>('ALL');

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
			minute: '2-digit',
			second: '2-digit'
		});
	}

	function getPackageFriendlyName(pkg: string): string {
		if (pkg.includes('bca')) return 'BCA Mobile';
		if (pkg.includes('mandiri')) return 'Livin by Mandiri';
		if (pkg.includes('brimo')) return 'BRImo';
		if (pkg.includes('bni')) return 'BNI Mobile';
		if (pkg.includes('dana')) return 'DANA';
		if (pkg.includes('gojek')) return 'GoPay';
		if (pkg.includes('ovo')) return 'OVO';
		if (pkg.includes('shopee')) return 'ShopeePay';
		return pkg;
	}

	async function loadEvents() {
		isLoading = true;
		try {
			const filter = statusFilter === 'ALL' ? undefined : statusFilter;
			events = await eventsApi.listEvents(filter, 100, 0);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat Event', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	onMount(() => {
		loadEvents();
	});
</script>

<Header title="Notifikasi Pembayaran (Events)" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Event Notifikasi Masuk</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Log notifikasi transaksi pembayaran yang ditangkap oleh Android Notification Listener.
			</p>
		</div>

		<Button
			variant="outline"
			size="sm"
			onclick={loadEvents}
			disabled={isLoading}
			class="gap-1.5 self-start sm:self-auto"
		>
			<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
			<span>Perbarui</span>
		</Button>
	</div>

	<!-- Status Filter -->
	<Card.Root class="border-border/60 p-4">
		<div class="flex flex-wrap items-center gap-1.5">
			{#each ['ALL', 'MATCHED', 'RECEIVED', 'UNMATCHED', 'AMBIGUOUS', 'LATE_PAYMENT_REVIEW', 'REJECTED'] as st (st)}
				<Button
					variant={statusFilter === st ? 'default' : 'outline'}
					size="sm"
					class="h-8 text-xs font-medium"
					onclick={() => {
						// eslint-disable-next-line @typescript-eslint/no-explicit-any
						statusFilter = st as any;
						loadEvents();
					}}
				>
					{st}
				</Button>
			{/each}
		</div>
	</Card.Root>

	<!-- Table -->
	<Card.Root class="border-border/60">
		<Table.Root>
			<Table.Header>
				<Table.Row class="hover:bg-transparent">
					<Table.Head>Sumber Aplikasi</Table.Head>
					<Table.Head>Nominal Terdeteksi</Table.Head>
					<Table.Head>Status Rekonsiliasi</Table.Head>
					<Table.Head>Confidence</Table.Head>
					<Table.Head>Waktu Transaksi</Table.Head>
					<Table.Head>Device Listener</Table.Head>
					<Table.Head class="text-right">Aksi</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if events.length > 0}
					{#each events as evt (evt.id)}
						<Table.Row class="transition-colors hover:bg-muted/40">
							<Table.Cell class="text-xs font-medium">
								<div class="flex items-center gap-2">
									<div
										class="flex h-7 w-7 items-center justify-center rounded bg-primary/10 text-primary"
									>
										<BellRing class="h-3.5 w-3.5" />
									</div>
									<div>
										<div class="font-semibold">{getPackageFriendlyName(evt.source_package)}</div>
										<div class="font-mono text-[10px] text-muted-foreground">
											{evt.source_package}
										</div>
									</div>
								</div>
							</Table.Cell>

							<Table.Cell class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
								{formatRupiah(evt.amount)}
							</Table.Cell>

							<Table.Cell>
								{#if evt.processing_status === 'MATCHED'}
									<Badge variant="default" class="bg-emerald-600 text-[10px]">MATCHED</Badge>
								{:else if evt.processing_status === 'RECEIVED'}
									<Badge variant="outline" class="border-blue-300 text-[10px] text-blue-600"
										>RECEIVED</Badge
									>
								{:else if evt.processing_status === 'AMBIGUOUS'}
									<Badge variant="outline" class="border-amber-300 text-[10px] text-amber-600"
										>AMBIGUOUS</Badge
									>
								{:else if evt.processing_status === 'LATE_PAYMENT_REVIEW'}
									<Badge variant="outline" class="border-purple-300 text-[10px] text-purple-600"
										>LATE REVIEW</Badge
									>
								{:else if evt.processing_status === 'UNMATCHED'}
									<Badge variant="secondary" class="text-[10px]">UNMATCHED</Badge>
								{:else}
									<Badge variant="destructive" class="text-[10px]">{evt.processing_status}</Badge>
								{/if}
							</Table.Cell>

							<Table.Cell class="font-mono text-xs">
								{(evt.confidence * 100).toFixed(0)}%
							</Table.Cell>

							<Table.Cell class="text-xs text-muted-foreground">
								{formatDate(evt.occurred_at)}
							</Table.Cell>

							<Table.Cell class="text-xs">
								<div class="flex items-center gap-1.5 text-muted-foreground">
									<Smartphone class="h-3 w-3" />
									<span>{evt.device?.name || 'Android Device'}</span>
								</div>
							</Table.Cell>

							<Table.Cell class="text-right">
								<Button
									variant="ghost"
									size="sm"
									class="h-7 w-7 p-0"
									onclick={() => {
										selectedEvent = evt;
										isRawOpen = true;
									}}
									title="Lihat Metadata"
								>
									<Eye class="h-4 w-4" />
								</Button>
							</Table.Cell>
						</Table.Row>
					{/each}
				{:else}
					<Table.Row>
						<Table.Cell colspan={7} class="h-28 text-center text-xs text-muted-foreground">
							{isLoading
								? 'Memuat data event...'
								: 'Belum ada notifikasi pembayaran yang ditangkap.'}
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
		</Table.Root>
	</Card.Root>
</main>

<!-- Raw Metadata Dialog -->
<Dialog.Root bind:open={isRawOpen}>
	<Dialog.Content class="max-w-lg">
		{#if selectedEvent}
			<Dialog.Header>
				<Dialog.Title class="text-base">Detail Event Notifikasi</Dialog.Title>
				<Dialog.Description class="text-xs">
					ID: {selectedEvent.id}
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-3 py-2 text-xs">
				<div class="space-y-1.5 rounded-lg border bg-muted/40 p-3">
					<div class="flex justify-between">
						<span class="text-muted-foreground">Nominal:</span>
						<span class="font-bold">{formatRupiah(selectedEvent.amount)}</span>
					</div>
					<div class="flex justify-between">
						<span class="text-muted-foreground">Package:</span>
						<span class="font-mono">{selectedEvent.source_package}</span>
					</div>
					<div class="flex justify-between">
						<span class="text-muted-foreground">Parser:</span>
						<span>{selectedEvent.parser_id || '-'} (v{selectedEvent.parser_version || '1.0'})</span>
					</div>
					<div class="flex justify-between">
						<span class="text-muted-foreground">Payload Hash:</span>
						<span class="max-w-60 truncate font-mono text-[10px]">{selectedEvent.payload_hash}</span
						>
					</div>
				</div>

				<div>
					<span class="mb-1 block font-semibold">Sanitized Raw Metadata:</span>
					<pre
						class="max-h-48 overflow-x-auto rounded-md bg-muted p-3 font-mono text-[11px] whitespace-pre-wrap">
						{selectedEvent.redacted_metadata || 'Tidak ada metadata tambahan.'}
					</pre>
				</div>
			</div>

			<Dialog.Footer>
				<Button size="sm" onclick={() => (isRawOpen = false)}>Tutup</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
