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
	import { devicesApi } from '$lib/api/devices';
	import type { AndroidDevice, DevicePairingCode } from '$lib/types';
	import { Smartphone, Plus, RefreshCw, Copy, Clock } from '@lucide/svelte';

	let devices = $state<AndroidDevice[]>([]);
	let isLoading = $state(true);
	let isPairOpen = $state(false);
	let newDeviceName = $state('Samsung Galaxy (Kasir)');
	let activePairingCode = $state<DevicePairingCode | null>(null);
	let isGeneratingCode = $state(false);

	function formatDate(dateStr: string): string {
		if (!dateStr) return '-';
		return new Date(dateStr).toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	async function loadDevices() {
		isLoading = true;
		try {
			devices = await devicesApi.listDevices();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat Perangkat', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	async function handleGenerateCode(e: SubmitEvent) {
		e.preventDefault();
		if (!newDeviceName) return;

		isGeneratingCode = true;
		try {
			activePairingCode = await devicesApi.generatePairingCode(newDeviceName);
			toast.success('Kode Pairing Dibuat', {
				description: 'Masukkan 6 digit kode ini pada aplikasi Android dalam waktu 10 menit.'
			});
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Membuat Kode', { description: err?.message });
		} finally {
			isGeneratingCode = false;
		}
	}

	async function revokeDevice(id: string, name: string) {
		if (!confirm(`Apakah Anda yakin ingin mencabut akses perangkat "${name}"?`)) return;

		try {
			await devicesApi.revokeDevice(id);
			toast.success('Perangkat Dicabut', {
				description: `Akses token untuk "${name}" telah dinonaktifkan.`
			});
			await loadDevices();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Mencabut Perangkat', { description: err?.message });
		}
	}

	function copyToClipboard(text: string) {
		navigator.clipboard.writeText(text);
		toast.success('Disalin', { description: 'Kode pairing disalin ke clipboard.' });
	}

	onMount(() => {
		loadDevices();
	});
</script>

<Header title="Perangkat Android Listener" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Perangkat Listener (Android)</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Kelola HP Android yang menjalankan aplikasi listener notifikasi perbankan & e-wallet.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={loadDevices}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button
				size="sm"
				onclick={() => {
					activePairingCode = null;
					isPairOpen = true;
				}}
				class="gap-1.5"
			>
				<Plus class="h-3.5 w-3.5" />
				<span>Hubungkan HP Baru</span>
			</Button>
		</div>
	</div>

	<!-- Table Card -->
	<Card.Root class="border-border/60">
		<Table.Root>
			<Table.Header>
				<Table.Row class="hover:bg-transparent">
					<Table.Head>Nama Perangkat</Table.Head>
					<Table.Head>Status Koneksi</Table.Head>
					<Table.Head>Akses Notifikasi</Table.Head>
					<Table.Head>Versi Aplikasi</Table.Head>
					<Table.Head>Heartbeat Terakhir</Table.Head>
					<Table.Head class="text-right">Aksi</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if devices.length > 0}
					{#each devices as dev (dev.id)}
						<Table.Row class="transition-colors hover:bg-muted/40">
							<Table.Cell class="text-xs font-semibold">
								<div class="flex items-center gap-2">
									<Smartphone class="h-4 w-4 text-muted-foreground" />
									<span>{dev.name}</span>
								</div>
							</Table.Cell>

							<Table.Cell>
								{#if dev.status === 'ACTIVE'}
									<div
										class="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
									>
										<span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
										<span>Online</span>
									</div>
								{:else if dev.status === 'REVOKED'}
									<Badge variant="destructive" class="text-[10px]">REVOKED</Badge>
								{:else}
									<Badge variant="secondary" class="text-[10px]">OFFLINE</Badge>
								{/if}
							</Table.Cell>

							<Table.Cell>
								{#if dev.notification_access_enabled}
									<Badge variant="outline" class="border-emerald-300 text-[10px] text-emerald-600">
										Izin Diberikan
									</Badge>
								{:else}
									<Badge variant="outline" class="border-rose-300 text-[10px] text-rose-600">
										Izin Belum Aktif
									</Badge>
								{/if}
							</Table.Cell>

							<Table.Cell class="font-mono text-xs text-muted-foreground">
								v{dev.app_version || '1.0.0'}
							</Table.Cell>

							<Table.Cell class="text-xs text-muted-foreground">
								{formatDate(dev.last_seen_at)}
							</Table.Cell>

							<Table.Cell class="text-right">
								{#if dev.status === 'ACTIVE'}
									<Button
										variant="ghost"
										size="sm"
										class="text-xs text-destructive hover:bg-destructive/10"
										onclick={() => revokeDevice(dev.id, dev.name)}
									>
										Cabut Akses
									</Button>
								{:else}
									<span class="text-xs text-muted-foreground italic">-</span>
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				{:else}
					<Table.Row>
						<Table.Cell colspan={6} class="h-28 text-center text-xs text-muted-foreground">
							{isLoading
								? 'Memuat data perangkat...'
								: 'Belum ada perangkat Android yang terhubung.'}
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
		</Table.Root>
	</Card.Root>
</main>

<!-- Pairing Dialog -->
<Dialog.Root bind:open={isPairOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2 text-base">
				<Smartphone class="h-4 w-4 text-primary" />
				<span>Pairing Perangkat Android Baru</span>
			</Dialog.Title>
			<Dialog.Description class="text-xs">
				Buat kode pairing untuk menautkan aplikasi Android Notification Listener secara aman.
			</Dialog.Description>
		</Dialog.Header>

		{#if !activePairingCode}
			<form onsubmit={handleGenerateCode} class="space-y-4 py-2 text-xs">
				<Field.Root>
					<Field.Label class="font-semibold">Nama Perangkat</Field.Label>
					<Input
						placeholder="Contoh: HP Kasir Utama (Redmi Note 12)"
						bind:value={newDeviceName}
						required
						class="mt-1 h-8 text-xs"
					/>
				</Field.Root>

				<Dialog.Footer class="pt-2">
					<Button type="button" variant="outline" size="sm" onclick={() => (isPairOpen = false)}>
						Batal
					</Button>
					<Button type="submit" size="sm" disabled={isGeneratingCode}>
						{isGeneratingCode ? 'Membuat...' : 'Buat Kode Pairing'}
					</Button>
				</Dialog.Footer>
			</form>
		{:else}
			<div class="space-y-4 py-3 text-center">
				<div class="rounded-xl border bg-muted/40 p-6">
					<span class="mb-2 block text-xs font-medium text-muted-foreground"
						>6 DIGIT KODE PAIRING</span
					>
					<div class="font-mono text-4xl font-extrabold tracking-widest text-primary select-all">
						{activePairingCode.code}
					</div>
					<div class="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
						<Clock class="h-3.5 w-3.5" />
						<span>Berlaku 10 menit</span>
					</div>
				</div>

				<p class="text-left text-xs leading-relaxed text-muted-foreground">
					Buka aplikasi <strong>Anuku Mobile</strong> di ponsel Android Anda, pilih menu
					<strong>Pair Device</strong>, dan masukkan kode di atas.
				</p>

				<div class="flex items-center justify-end gap-2 pt-2">
					<Button
						variant="outline"
						size="sm"
						onclick={() => copyToClipboard(activePairingCode!.code)}
						class="gap-1.5 text-xs"
					>
						<Copy class="h-3.5 w-3.5" />
						<span>Salin Kode</span>
					</Button>
					<Button
						size="sm"
						onclick={() => {
							isPairOpen = false;
							loadDevices();
						}}
						class="text-xs"
					>
						Selesai
					</Button>
				</div>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
