<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { toast } from 'svelte-sonner';
	import { invoicesApi } from '$lib/api/invoices';
	import type { Invoice, InvoiceStatus } from '$lib/types';
	import { Search, RefreshCw, Eye, Ban, Copy, Plus } from '@lucide/svelte';

	let invoices = $state<Invoice[]>([]);
	let selectedInvoice = $state<Invoice | null>(null);
	let isDetailOpen = $state(false);
	let isCreateOpen = $state(false);
	let isCreating = $state(false);
	let isLoading = $state(true);
	let statusFilter = $state<InvoiceStatus | 'ALL'>('ALL');
	let searchQuery = $state('');

	let mockAmount = $state(50000);
	let mockExternalId = $state('');
	let mockDescription = $state('Uji Coba Pembayaran QRIS');

	function openCreateModal() {
		mockExternalId = `ORDER-${Date.now().toString().slice(-6)}`;
		mockAmount = 50000;
		mockDescription = 'Uji Coba Pembayaran QRIS';
		isCreateOpen = true;
	}

	async function handleCreateInvoice() {
		if (mockAmount <= 0) {
			toast.error('Nominal harus lebih dari 0');
			return;
		}
		isCreating = true;
		try {
			const inv = await invoicesApi.createInvoice({
				external_id: mockExternalId || `ORDER-${Date.now().toString().slice(-6)}`,
				amount: mockAmount,
				description: mockDescription,
				expires_in: 900
			});
			toast.success('Mock Invoice Berhasil Dibuat!', {
				description: `No: ${inv.invoice_number} | Total Tagihan: ${formatRupiah(inv.total_amount)} (Kode Unik: ${inv.unique_code})`
			});
			isCreateOpen = false;
			await loadInvoices();
			selectedInvoice = inv;
			isDetailOpen = true;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Membuat Invoice', {
				description: err?.message || 'Pastikan Profil QRIS Aktif sudah tersedia di menu QRIS Profiles.'
			});
		} finally {
			isCreating = false;
		}
	}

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
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	async function loadInvoices() {
		isLoading = true;
		try {
			const filter = statusFilter === 'ALL' ? undefined : statusFilter;
			invoices = await invoicesApi.listInvoices(filter, 100, 0);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat Invoice', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	async function cancelInvoice(id: string) {
		try {
			const updated = await invoicesApi.cancelInvoice(id);
			toast.success('Invoice Dibatalkan', {
				description: `Invoice ${updated.invoice_number} berhasil dibatalkan dan kode unik dilepas.`
			});
			isDetailOpen = false;
			await loadInvoices();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Membatalkan', { description: err?.message });
		}
	}

	function copyToClipboard(text: string, label: string) {
		navigator.clipboard.writeText(text);
		toast.success('Disalin', { description: `${label} telah disalin ke clipboard.` });
	}

	let filteredInvoices = $derived(
		invoices.filter((inv) => {
			const query = searchQuery.toLowerCase().trim();
			if (!query) return true;
			return (
				inv.invoice_number.toLowerCase().includes(query) ||
				(inv.external_id && inv.external_id.toLowerCase().includes(query)) ||
				(inv.description && inv.description.toLowerCase().includes(query))
			);
		})
	);

	onMount(() => {
		loadInvoices();
	});
</script>

<Header title="Kelola Tagihan Invoice" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Controls -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Daftar Tagihan (Invoices)</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Semua invoice yang dialokasikan kode unik pembayaran untuk rekonsiliasi QRIS.
			</p>
		</div>

		<div class="flex items-center gap-2 self-start sm:self-auto">
			<Button
				variant="outline"
				size="sm"
				onclick={loadInvoices}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button
				size="sm"
				onclick={openCreateModal}
				class="gap-1.5"
			>
				<Plus class="h-3.5 w-3.5" />
				<span>Buat Mock Invoice</span>
			</Button>
		</div>
	</div>

	<!-- Filter & Search Toolbar -->
	<Card.Root class="border-border/60 p-4">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<!-- Status Filter Pills -->
			<div class="flex flex-wrap items-center gap-1.5">
				{#each ['ALL', 'PENDING', 'PAID', 'EXPIRED', 'CANCELLED'] as st (st)}
					<Button
						variant={statusFilter === st ? 'default' : 'outline'}
						size="sm"
						class="h-8 text-xs font-medium"
						onclick={() => {
							// eslint-disable-next-line @typescript-eslint/no-explicit-any
							statusFilter = st as any;
							loadInvoices();
						}}
					>
						{st}
					</Button>
				{/each}
			</div>

			<!-- Search Bar -->
			<div class="relative w-full sm:w-72">
				<Search class="absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
				<Input
					placeholder="Cari No. Invoice / Order ID..."
					bind:value={searchQuery}
					class="h-8 pl-9 text-xs"
				/>
			</div>
		</div>
	</Card.Root>

	<!-- Table Card -->
	<Card.Root class="border-border/60">
		<Table.Root>
			<Table.Header>
				<Table.Row class="hover:bg-transparent">
					<Table.Head class="w-45">No. Invoice</Table.Head>
					<Table.Head>Keterangan / Order ID</Table.Head>
					<Table.Head>Total Nominal</Table.Head>
					<Table.Head>Kode Unik</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head>Kedaluwarsa</Table.Head>
					<Table.Head class="text-right">Aksi</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if filteredInvoices.length > 0}
					{#each filteredInvoices as inv (inv.id)}
						<Table.Row class="transition-colors hover:bg-muted/40">
							<Table.Cell class="text-xs font-medium">
								<div class="flex items-center gap-1.5">
									<span>{inv.invoice_number}</span>
									<button
										type="button"
										onclick={() => copyToClipboard(inv.invoice_number, 'Nomor Invoice')}
										class="text-muted-foreground hover:text-foreground"
										title="Salin No. Invoice"
									>
										<Copy class="h-3 w-3" />
									</button>
								</div>
							</Table.Cell>

							<Table.Cell class="text-xs">
								<div class="max-w-50 truncate" title={inv.description || inv.external_id || '-'}>
									{inv.description || inv.external_id || '-'}
								</div>
								{#if inv.external_id}
									<div class="text-[11px] text-muted-foreground">ID: {inv.external_id}</div>
								{/if}
							</Table.Cell>

							<Table.Cell class="text-xs font-semibold">
								{formatRupiah(inv.total_amount)}
							</Table.Cell>

							<Table.Cell>
								<Badge variant="outline" class="font-mono text-[11px] font-semibold text-primary">
									+{inv.unique_code}
								</Badge>
							</Table.Cell>

							<Table.Cell>
								{#if inv.status === 'PAID'}
									<Badge variant="default" class="bg-emerald-600 text-[11px]">PAID</Badge>
								{:else if inv.status === 'PENDING'}
									<Badge
										variant="outline"
										class="border-amber-300 text-[11px] text-amber-600 dark:border-amber-700"
										>PENDING</Badge
									>
								{:else if inv.status === 'EXPIRED'}
									<Badge variant="secondary" class="text-[11px]">EXPIRED</Badge>
								{:else}
									<Badge variant="destructive" class="text-[11px]">{inv.status}</Badge>
								{/if}
							</Table.Cell>

							<Table.Cell class="text-xs text-muted-foreground">
								{formatDate(inv.expired_at)}
							</Table.Cell>

							<Table.Cell class="text-right">
								<Button
									variant="ghost"
									size="sm"
									class="h-7 w-7 p-0"
									onclick={() => {
										selectedInvoice = inv;
										isDetailOpen = true;
									}}
									title="Lihat Detail"
								>
									<Eye class="h-4 w-4" />
								</Button>
							</Table.Cell>
						</Table.Row>
					{/each}
				{:else}
					<Table.Row>
						<Table.Cell colspan={7} class="h-28 text-center text-xs text-muted-foreground">
							{isLoading ? 'Memuat data invoice...' : 'Tidak ada invoice yang sesuai kriteria.'}
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
		</Table.Root>
	</Card.Root>
</main>

<!-- Invoice Detail Dialog -->
<Dialog.Root bind:open={isDetailOpen}>
	<Dialog.Content class="max-w-lg sm:max-w-xl">
		{#if selectedInvoice}
			<Dialog.Header>
				<Dialog.Title class="flex items-center justify-between text-base">
					<span>Detail Invoice {selectedInvoice.invoice_number}</span>
					<Badge variant={selectedInvoice.status === 'PAID' ? 'default' : 'outline'}>
						{selectedInvoice.status}
					</Badge>
				</Dialog.Title>
				<Dialog.Description class="text-xs">
					Dibuat pada {formatDate(selectedInvoice.created_at)}
				</Dialog.Description>
			</Dialog.Header>

			<div class="grid gap-4 py-3 text-xs">
				<!-- Nominal breakdown box -->
				<div class="space-y-2 rounded-lg border bg-muted/40 p-3">
					<div class="flex justify-between">
						<span class="text-muted-foreground">Nominal Dasar:</span>
						<span>{formatRupiah(selectedInvoice.base_amount)}</span>
					</div>
					<div class="flex justify-between">
						<span class="text-muted-foreground">Kode Nominal Unik:</span>
						<span class="font-mono font-bold text-primary">+{selectedInvoice.unique_code}</span>
					</div>
					<div class="flex justify-between border-t pt-2 text-sm font-bold">
						<span>Total Pembayaran:</span>
						<span class="text-primary">{formatRupiah(selectedInvoice.total_amount)}</span>
					</div>
				</div>

				<!-- Info rows -->
				<div class="grid grid-cols-2 gap-3">
					<div>
						<span class="text-muted-foreground">Order Ref:</span>
						<div class="mt-0.5 font-medium">{selectedInvoice.external_id || '-'}</div>
					</div>
					<div>
						<span class="text-muted-foreground">Profil QRIS:</span>
						<div class="mt-0.5 font-medium">
							{selectedInvoice.qris_profile?.merchant_label || 'Default Profile'}
						</div>
					</div>
					<div>
						<span class="text-muted-foreground">Batas Waktu Expiry:</span>
						<div class="mt-0.5 font-medium">{formatDate(selectedInvoice.expired_at)}</div>
					</div>
					<div>
						<span class="text-muted-foreground">Waktu Terbayar:</span>
						<div class="mt-0.5 font-medium">
							{selectedInvoice.paid_at ? formatDate(selectedInvoice.paid_at) : '-'}
						</div>
					</div>
				</div>

				<!-- QR Image preview if available -->
				{#if selectedInvoice.qr_image_url}
					<div class="pt-2 text-center">
						<span class="mb-2 block font-medium text-muted-foreground">Gambar QRIS Pelanggan</span>
						<div class="inline-block rounded-lg border bg-white p-3 shadow-sm">
							<img
								src={selectedInvoice.qr_image_url}
								alt="QRIS"
								class="mx-auto h-44 w-44 object-contain"
							/>
						</div>
					</div>
				{/if}
			</div>

			<Dialog.Footer class="flex items-center justify-between pt-2 sm:justify-between">
				{#if selectedInvoice.status === 'PENDING'}
					<Button
						variant="destructive"
						size="sm"
						class="gap-1.5 text-xs"
						onclick={() => cancelInvoice(selectedInvoice!.id)}
					>
						<Ban class="h-3.5 w-3.5" />
						<span>Batalkan Invoice</span>
					</Button>
				{:else}
					<div></div>
				{/if}

				<Button variant="outline" size="sm" onclick={() => (isDetailOpen = false)} class="text-xs">
					Tutup
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- Create Mock Invoice Modal -->
<Dialog.Root bind:open={isCreateOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Buat Mock Invoice (Testing)</Dialog.Title>
			<Dialog.Description class="text-xs">
				Buat invoice baru dengan alokasi kode unik 3 digit secara otomatis untuk menguji rekonsiliasi pembayaran.
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4 py-2 text-xs">
			<div class="space-y-1.5">
				<label for="mock-order-id" class="font-medium text-foreground">Order ID / External ID</label>
				<Input
					id="mock-order-id"
					bind:value={mockExternalId}
					placeholder="ORDER-12345"
					class="h-9 text-xs"
				/>
			</div>

			<div class="space-y-1.5">
				<label for="mock-amount" class="font-medium text-foreground">Nominal Tagihan Dasar (Rp)</label>
				<Input
					id="mock-amount"
					type="number"
					bind:value={mockAmount}
					placeholder="50000"
					class="h-9 text-xs"
				/>
				<p class="text-[11px] text-muted-foreground">
					Sistem backend akan otomatis menambahkan kode unik 2 digit (10-99) ke nominal ini.
				</p>
			</div>

			<div class="space-y-1.5">
				<label for="mock-desc" class="font-medium text-foreground">Deskripsi Pembayaran</label>
				<Input
					id="mock-desc"
					bind:value={mockDescription}
					placeholder="Uji Coba Pembayaran QRIS"
					class="h-9 text-xs"
				/>
			</div>
		</div>

		<Dialog.Footer class="pt-2">
			<Button
				variant="outline"
				size="sm"
				onclick={() => (isCreateOpen = false)}
				disabled={isCreating}
				class="text-xs"
			>
				Batal
			</Button>
			<Button
				size="sm"
				onclick={handleCreateInvoice}
				disabled={isCreating}
				class="gap-1.5 text-xs"
			>
				{#if isCreating}
					<RefreshCw class="h-3.5 w-3.5 animate-spin" />
					<span>Membuat...</span>
				{:else}
					<Plus class="h-3.5 w-3.5" />
					<span>Buat Tagihan</span>
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
