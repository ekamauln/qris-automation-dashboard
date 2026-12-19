<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { dashboardApi } from '$lib/api/dashboard';
	import { invoicesApi } from '$lib/api/invoices';
	import { devicesApi } from '$lib/api/devices';
	import type { DashboardSummary, Invoice, AndroidDevice } from '$lib/types';
	import {
		CheckCircle2,
		Clock,
		Smartphone,
		RefreshCw,
		ArrowRight,
		FileText,
		QrCode,
		TrendingUp,
		ShieldAlert
	} from '@lucide/svelte';

	let summary = $state<DashboardSummary | null>(null);
	let recentInvoices = $state<Invoice[]>([]);
	let devices = $state<AndroidDevice[]>([]);
	let isLoading = $state(true);

	function formatRupiah(amount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			maximumFractionDigits: 0
		}).format(amount);
	}

	function formatDate(dateStr: string): string {
		return new Date(dateStr).toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	async function loadDashboard() {
		isLoading = true;
		try {
			const [sumData, invData, devData] = await Promise.all([
				dashboardApi.getSummary(),
				invoicesApi.listInvoices(undefined, 5, 0),
				devicesApi.listDevices()
			]);
			summary = sumData;
			recentInvoices = invData;
			devices = devData;
		} catch (err) {
			console.error('Failed to load dashboard:', err);
		} finally {
			isLoading = false;
		}
	}

	onMount(() => {
		loadDashboard();
		const interval = setInterval(loadDashboard, 15000);
		return () => clearInterval(interval);
	});
</script>

<Header title="Overview Dashboard" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar Action -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Ringkasan Sistem Otomasi</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Pantau transaksi QRIS statis, notifikasi listener, dan status rekonsiliasi secara real-time.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={loadDashboard}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button size="sm" href="/invoices" class="gap-1.5">
				<span>Kelola Invoice</span>
				<ArrowRight class="h-3.5 w-3.5" />
			</Button>
		</div>
	</div>

	<!-- Metric Cards Grid -->
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<!-- Total Amount Today -->
		<Card.Root class="border-border/60">
			<Card.Header class="flex flex-row items-center justify-between pb-2">
				<Card.Title class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
					Nominal Invoice Hari Ini
				</Card.Title>
				<TrendingUp class="h-4 w-4 text-primary" />
			</Card.Header>
			<Card.Content>
				<div class="text-2xl font-bold">
					{summary ? formatRupiah(summary.total_amount_today) : 'Rp 0'}
				</div>
				<p class="mt-1 text-xs text-muted-foreground">
					Dari total {summary?.total_invoices_today ?? 0} invoice dibuat hari ini
				</p>
			</Card.Content>
		</Card.Root>

		<!-- Paid Today -->
		<Card.Root class="border-border/60">
			<Card.Header class="flex flex-row items-center justify-between pb-2">
				<Card.Title class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
					Pembayaran Sukses
				</Card.Title>
				<CheckCircle2 class="h-4 w-4 text-emerald-500" />
			</Card.Header>
			<Card.Content>
				<div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
					{summary ? formatRupiah(summary.paid_amount_today) : 'Rp 0'}
				</div>
				<p class="mt-1 text-xs text-muted-foreground">
					{summary?.paid_invoices_today ?? 0} invoice telah terkonfirmasi
				</p>
			</Card.Content>
		</Card.Root>

		<!-- Pending Invoices -->
		<Card.Root class="border-border/60">
			<Card.Header class="flex flex-row items-center justify-between pb-2">
				<Card.Title class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
					Menunggu Pembayaran
				</Card.Title>
				<Clock class="h-4 w-4 text-amber-500" />
			</Card.Header>
			<Card.Content>
				<div class="text-2xl font-bold text-amber-600 dark:text-amber-400">
					{summary?.pending_invoices ?? 0}
				</div>
				<p class="mt-1 text-xs text-muted-foreground">Invoice aktif dengan alokasi kode unik</p>
			</Card.Content>
		</Card.Root>

		<!-- Review Queue Required -->
		<Card.Root class="border-border/60">
			<Card.Header class="flex flex-row items-center justify-between pb-2">
				<Card.Title class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
					Perlu Review Manual
				</Card.Title>
				<ShieldAlert class="h-4 w-4 text-rose-500" />
			</Card.Header>
			<Card.Content>
				<div class="text-2xl font-bold text-rose-600 dark:text-rose-400">
					{(summary?.unmatched_events ?? 0) + (summary?.ambiguous_events ?? 0)}
				</div>
				<p class="mt-1 text-xs text-muted-foreground">
					{summary?.unmatched_events ?? 0} tidak cocok, {summary?.ambiguous_events ?? 0} ambigu
				</p>
			</Card.Content>
		</Card.Root>
	</div>

	<!-- Two Columns: Device Status & Recent Transactions -->
	<div class="grid gap-6 lg:grid-cols-3">
		<!-- Left: Recent Invoices (2 Cols) -->
		<div class="space-y-4 lg:col-span-2">
			<Card.Root class="border-border/60">
				<Card.Header class="flex flex-row items-center justify-between">
					<div>
						<Card.Title class="text-base font-semibold">Transaksi Invoice Terbaru</Card.Title>
						<Card.Description class="text-xs"
							>Invoice yang baru saja dibuat atau dibayar</Card.Description
						>
					</div>
					<Button variant="ghost" size="sm" href="/invoices" class="gap-1 text-xs">
						<span>Lihat Semua</span>
						<ArrowRight class="h-3.5 w-3.5" />
					</Button>
				</Card.Header>
				<Card.Content class="p-0">
					{#if recentInvoices.length > 0}
						<div class="divide-y divide-border/50">
							{#each recentInvoices as inv (inv.id)}
								<div
									class="flex items-center justify-between p-4 text-sm transition-colors hover:bg-muted/30"
								>
									<div class="space-y-1">
										<div class="flex items-center gap-2">
											<span class="text-xs font-semibold tracking-tight">{inv.invoice_number}</span>
											{#if inv.status === 'PAID'}
												<Badge variant="default" class="bg-emerald-600 py-0 text-[10px]">PAID</Badge
												>
											{:else if inv.status === 'PENDING'}
												<Badge
													variant="outline"
													class="border-amber-300 py-0 text-[10px] text-amber-600 dark:border-amber-700"
													>PENDING</Badge
												>
											{:else if inv.status === 'EXPIRED'}
												<Badge variant="secondary" class="py-0 text-[10px]">EXPIRED</Badge>
											{:else}
												<Badge variant="outline" class="py-0 text-[10px]">{inv.status}</Badge>
											{/if}
										</div>
										<p class="text-xs text-muted-foreground">
											{inv.description || inv.external_id || 'Tanpa keterangan'} • {formatDate(
												inv.created_at
											)}
										</p>
									</div>

									<div class="text-right">
										<div class="text-sm font-bold">{formatRupiah(inv.total_amount)}</div>
										<div class="text-[11px] text-muted-foreground">
											Kode: +{inv.unique_code}
										</div>
									</div>
								</div>
							{/each}
						</div>
					{:else}
						<div class="p-8 text-center text-xs text-muted-foreground">
							Belum ada transaksi invoice hari ini.
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>

		<!-- Right: Listener Device Health & Quick Actions -->
		<div class="space-y-6">
			<!-- Device Status Card -->
			<Card.Root class="border-border/60">
				<Card.Header class="pb-3">
					<div class="flex items-center justify-between">
						<Card.Title class="text-base font-semibold">Listener Perangkat</Card.Title>
						<Smartphone class="h-4 w-4 text-muted-foreground" />
					</div>
					<Card.Description class="text-xs">Status Android Notification Listener</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-3">
					{#if devices.length > 0}
						{#each devices as dev (dev.id)}
							<div
								class="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3"
							>
								<div class="space-y-1">
									<div class="flex items-center gap-1.5">
										<span
											class="h-2 w-2 rounded-full {dev.status === 'ACTIVE'
												? 'bg-emerald-500'
												: 'bg-rose-500'}"
										></span>
										<span class="text-xs font-semibold">{dev.name}</span>
									</div>
									<div class="text-[11px] text-muted-foreground">
										{dev.notification_access_enabled
											? 'Akses Notifikasi: Aktif'
											: 'Akses Notifikasi: Nonaktif'}
									</div>
								</div>

								<div class="text-right text-[11px] text-muted-foreground">
									Seen {formatDate(dev.last_seen_at)}
								</div>
							</div>
						{/each}
					{:else}
						<div class="rounded-lg border border-dashed bg-muted/20 p-4 text-center">
							<p class="text-xs text-muted-foreground">Belum ada perangkat Android terhubung.</p>
							<Button variant="outline" size="sm" href="/devices" class="mt-3 text-xs">
								Hubungkan Perangkat
							</Button>
						</div>
					{/if}
				</Card.Content>
			</Card.Root>

			<!-- Quick Shortcuts -->
			<Card.Root class="border-border/60">
				<Card.Header class="pb-2">
					<Card.Title class="text-sm font-semibold">Aksi Cepat</Card.Title>
				</Card.Header>
				<Card.Content class="grid grid-cols-2 gap-2 text-xs">
					<Button variant="outline" href="/qris" class="h-9 justify-start gap-2 text-xs">
						<QrCode class="h-3.5 w-3.5 text-primary" />
						<span>Profil QRIS</span>
					</Button>
					<Button variant="outline" href="/devices" class="h-9 justify-start gap-2 text-xs">
						<Smartphone class="h-3.5 w-3.5 text-blue-500" />
						<span>Pair Device</span>
					</Button>
					<Button variant="outline" href="/review" class="h-9 justify-start gap-2 text-xs">
						<ShieldAlert class="h-3.5 w-3.5 text-rose-500" />
						<span>Review Event</span>
					</Button>
					<Button variant="outline" href="/api-keys" class="h-9 justify-start gap-2 text-xs">
						<FileText class="h-3.5 w-3.5 text-amber-500" />
						<span>API Keys</span>
					</Button>
				</Card.Content>
			</Card.Root>
		</div>
	</div>
</main>
