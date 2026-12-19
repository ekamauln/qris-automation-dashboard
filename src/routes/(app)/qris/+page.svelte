<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/components/layout/header.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { toast } from 'svelte-sonner';
	import { qrisApi } from '$lib/api/qris';
	import type { QRISProfile } from '$lib/types';
	import { QrCode, Plus, CheckCircle2, RefreshCw, Building2, Sparkles } from '@lucide/svelte';
	import { MOCK_QRIS_B64 } from '$lib/constants/mock-qris';

	let profiles = $state<QRISProfile[]>([]);
	let isLoading = $state(true);
	let isCreateOpen = $state(false);
	let isSubmitting = $state(false);

	let name = $state('');
	let merchantLabel = $state('');
	let nmid = $state('');
	let qrPayload = $state('');
	let imageBase64 = $state('');
	let imageExt = $state('.png');
	let imagePreview = $state<string | null>(null);

	function formatDate(dateStr: string): string {
		return new Date(dateStr).toLocaleString('id-ID', {
			day: '2-digit',
			month: 'short',
			year: 'numeric'
		});
	}

	async function loadProfiles() {
		isLoading = true;
		try {
			profiles = await qrisApi.listProfiles();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat Profil QRIS', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	async function activateProfile(id: string, profileName: string) {
		try {
			await qrisApi.activateProfile(id);
			toast.success('Profil Diaktifkan', {
				description: `Profil QRIS "${profileName}" sekarang aktif untuk pembuatan invoice baru.`
			});
			await loadProfiles();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Mengaktifkan Profil', { description: err?.message });
		}
	}

	function handleFileChange(e: Event) {
		const target = e.target as HTMLInputElement;
		const file = target.files?.[0];
		if (!file) return;

		imageExt = file.name.substring(file.name.lastIndexOf('.')) || '.png';
		const reader = new FileReader();
		reader.onload = () => {
			const result = reader.result as string;
			imagePreview = result;
			// Strip prefix "data:image/...;base64,"
			const commaIndex = result.indexOf(',');
			if (commaIndex !== -1) {
				imageBase64 = result.substring(commaIndex + 1);
			} else {
				imageBase64 = result;
			}
		};
		reader.readAsDataURL(file);
	}

	function applyMockDemo() {
		name = 'BCA Static QRIS Demo';
		merchantLabel = 'Toko Kopi Anuku Demo';
		nmid = 'ID1020021389100';
		qrPayload =
			'00020101021126590014ID.LINKAJA.WWW01189360091100213891000208102138910303UMI51440014ID.CO.QRIS.WWW0215ID10200213891000303UMI5204581253033605802ID5919Toko Kopi Anuku Demo6007JAKARTA61051234062070703A0163041234';
		imageBase64 = MOCK_QRIS_B64;
		imageExt = '.png';
		imagePreview = 'data:image/png;base64,' + MOCK_QRIS_B64;
		toast.info('Template Mock QRIS Dimuat', {
			description: 'Data dan gambar QRIS contoh siap disimpan.'
		});
	}

	async function handleCreateProfile(e: SubmitEvent) {
		e.preventDefault();
		if (!name || !merchantLabel) {
			toast.error('Form Belum Lengkap', {
				description: 'Nama profil dan nama merchant wajib diisi.'
			});
			return;
		}

		isSubmitting = true;
		try {
			await qrisApi.createProfile({
				name,
				merchant_label: merchantLabel,
				nmid,
				qr_payload: qrPayload,
				image_base64: imageBase64 || undefined,
				image_ext: imageExt
			});
			toast.success('Profil QRIS Tersimpan', {
				description: `Profil "${name}" berhasil ditambahkan dan otomatis diaktifkan.`
			});
			isCreateOpen = false;
			// Reset form
			name = '';
			merchantLabel = '';
			nmid = '';
			qrPayload = '';
			imageBase64 = '';
			imagePreview = null;
			await loadProfiles();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Menyimpan Profil', { description: err?.message });
		} finally {
			isSubmitting = false;
		}
	}

	onMount(() => {
		loadProfiles();
	});
</script>

<Header title="Profil QRIS Statis" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Profil QRIS Merchant</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				Daftarkan QRIS statis milik Anda yang akan ditampilkan pada halaman pembayaran pelanggan.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={loadProfiles}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button size="sm" onclick={() => (isCreateOpen = true)} class="gap-1.5">
				<Plus class="h-3.5 w-3.5" />
				<span>Tambah Profil QRIS</span>
			</Button>
		</div>
	</div>

	<!-- Profile Cards Grid -->
	<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
		{#if profiles.length > 0}
			{#each profiles as p (p.id)}
				<Card.Root
					class="relative overflow-hidden border-border/60 transition-all {p.is_active
						? 'shadow-md ring-2 ring-primary'
						: 'hover:border-border'}"
				>
					{#if p.is_active}
						<div
							class="absolute top-0 right-0 rounded-bl-lg bg-primary px-2.5 py-1 text-[10px] font-bold tracking-wider text-primary-foreground uppercase"
						>
							Aktif Dipakai
						</div>
					{/if}

					<Card.Header class="pb-3">
						<div class="flex items-start justify-between">
							<div class="space-y-1">
								<Card.Title class="text-base font-semibold">{p.name}</Card.Title>
								<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
									<Building2 class="h-3.5 w-3.5" />
									<span>{p.merchant_label}</span>
								</div>
							</div>
						</div>
					</Card.Header>

					<Card.Content class="space-y-4">
						<!-- QR Image Box -->
						<div class="rounded-lg border bg-muted/40 p-3 text-center">
							{#if p.image_path}
								<img
									src="http://localhost:8080/qris/image/{p.image_path}"
									alt={p.name}
									class="mx-auto h-44 w-44 rounded border bg-white object-contain p-2"
								/>
							{:else}
								<div
									class="mx-auto flex h-44 w-44 flex-col items-center justify-center rounded border border-dashed text-muted-foreground"
								>
									<QrCode class="mb-1 h-8 w-8" />
									<span class="text-xs">Gambar QR tidak diunggah</span>
								</div>
							{/if}
						</div>

						<div class="space-y-1 text-xs">
							<div class="flex justify-between">
								<span class="text-muted-foreground">NMID:</span>
								<span class="font-mono">{p.nmid || '-'}</span>
							</div>
							<div class="flex justify-between">
								<span class="text-muted-foreground">Dibuat:</span>
								<span>{formatDate(p.created_at)}</span>
							</div>
						</div>
					</Card.Content>

					<Card.Footer class="border-t pt-1">
						{#if p.is_active}
							<div class="flex items-center gap-1.5 text-xs font-medium text-primary">
								<CheckCircle2 class="h-4 w-4" />
								<span>Sedang digunakan oleh sistem</span>
							</div>
						{:else}
							<Button
								variant="outline"
								size="sm"
								class="w-full text-xs"
								onclick={() => activateProfile(p.id, p.name)}
							>
								Jadikan Profil Aktif
							</Button>
						{/if}
					</Card.Footer>
				</Card.Root>
			{/each}
		{:else}
			<div class="col-span-full rounded-xl border border-dashed p-12 text-center">
				<QrCode class="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
				<h3 class="text-base font-semibold">Belum Ada Profil QRIS</h3>
				<p class="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
					Tambahkan gambar QRIS statis merchant Anda agar pelanggan dapat melakukan pembayaran pada
					invoice.
				</p>
				<Button size="sm" class="mt-4 gap-1.5" onclick={() => (isCreateOpen = true)}>
					<Plus class="h-3.5 w-3.5" />
					<span>Unggah Profil Pertama</span>
				</Button>
			</div>
		{/if}
	</div>
</main>

<!-- Create Profile Dialog -->
<Dialog.Root bind:open={isCreateOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-base">Tambah Profil QRIS Baru</Dialog.Title>
			<Dialog.Description class="text-xs">
				Unggah gambar QRIS statis dan identitas merchant Anda.
			</Dialog.Description>
		</Dialog.Header>

		<form onsubmit={handleCreateProfile} class="space-y-4 py-2 text-xs">
			<div
				class="flex items-center justify-between rounded-lg border border-dashed border-primary/40 bg-primary/5 p-2.5"
			>
				<div class="space-y-0.5 pr-2">
					<div class="flex items-center gap-1.5 text-xs font-semibold text-primary">
						<Sparkles class="h-3.5 w-3.5" />
						<span>Belum Punya QR Merchant?</span>
					</div>
					<p class="text-[11px] text-muted-foreground">
						Isi otomatis gambar mock QRIS dan data profil contoh untuk uji coba.
					</p>
				</div>
				<Button
					type="button"
					size="sm"
					variant="secondary"
					class="h-7 text-xs font-medium shrink-0"
					onclick={applyMockDemo}
				>
					Isi Mock Demo
				</Button>
			</div>

			<Field.Root>
				<Field.Label class="font-semibold">Nama Profil (Internal)</Field.Label>
				<Input
					placeholder="Contoh: QRIS BCA Toko Pusat"
					bind:value={name}
					required
					class="mt-1 h-8 text-xs"
				/>
			</Field.Root>

			<Field.Root>
				<Field.Label class="font-semibold">Nama Merchant (Sesuai QRIS)</Field.Label>
				<Input
					placeholder="Contoh: Toko Maju Jaya"
					bind:value={merchantLabel}
					required
					class="mt-1 h-8 text-xs"
				/>
			</Field.Root>

			<Field.Root>
				<Field.Label class="font-semibold">NMID (Opsional)</Field.Label>
				<Input placeholder="Contoh: ID1020000000000" bind:value={nmid} class="mt-1 h-8 text-xs" />
			</Field.Root>

			<Field.Root>
				<Field.Label class="font-semibold">Payload QR String EMV (Opsional)</Field.Label>
				<Input
					placeholder="00020101021126590014ID.LINKAJA.WWW..."
					bind:value={qrPayload}
					class="mt-1 h-8 text-xs"
				/>
			</Field.Root>

			<!-- File Picker -->
			<Field.Root>
				<Field.Label class="font-semibold">Gambar QRIS (.png / .jpg)</Field.Label>
				<input
					type="file"
					accept="image/png,image/jpeg,image/webp"
					onchange={handleFileChange}
					class="mt-1 block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground hover:file:bg-primary/90"
				/>
				{#if imagePreview}
					<div class="mt-2 text-center">
						<img
							src={imagePreview}
							alt="Preview"
							class="mx-auto h-32 w-32 rounded border bg-white object-contain p-1"
						/>
					</div>
				{/if}
			</Field.Root>

			<Dialog.Footer class="pt-3">
				<Button type="button" variant="outline" size="sm" onclick={() => (isCreateOpen = false)}>
					Batal
				</Button>
				<Button type="submit" size="sm" disabled={isSubmitting}>
					{isSubmitting ? 'Menyimpan...' : 'Simpan Profil'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
