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
	import { authApi } from '$lib/api/auth';
	import type { APIKey, CreatedAPIKey } from '$lib/types';
	import { Key, Plus, RefreshCw, Copy, ShieldCheck } from '@lucide/svelte';

	let apiKeys = $state<APIKey[]>([]);
	let isLoading = $state(true);
	let isCreateOpen = $state(false);
	let isSecretOpen = $state(false);
	let createdKeyInfo = $state<CreatedAPIKey | null>(null);

	let keyName = $state('Production Web App');
	let keyScope = $state('all');
	let isSubmitting = $state(false);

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

	async function loadApiKeys() {
		isLoading = true;
		try {
			apiKeys = await authApi.listApiKeys();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Memuat API Keys', { description: err?.message });
		} finally {
			isLoading = false;
		}
	}

	async function handleCreateKey(e: SubmitEvent) {
		e.preventDefault();
		if (!keyName) return;

		isSubmitting = true;
		try {
			const res = await authApi.createApiKey(keyName, keyScope);
			createdKeyInfo = res;
			isCreateOpen = false;
			isSecretOpen = true;
			keyName = '';
			await loadApiKeys();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Membuat API Key', { description: err?.message });
		} finally {
			isSubmitting = false;
		}
	}

	async function revokeKey(id: string, name: string) {
		if (
			!confirm(
				`Revoke API Key "${name}"? Klien yang menggunakan key ini tidak dapat mengakses API lagi.`
			)
		)
			return;
		try {
			await authApi.revokeApiKey(id);
			toast.success('API Key Dinonaktifkan');
			await loadApiKeys();
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} catch (err: any) {
			toast.error('Gagal Revoke', { description: err?.message });
		}
	}

	function copyToClipboard(text: string) {
		navigator.clipboard.writeText(text);
		toast.success('Disalin', { description: 'API Key disalin ke clipboard.' });
	}

	onMount(() => {
		loadApiKeys();
	});
</script>

<Header title="Kelola Kredensial API Keys" />

<main class="space-y-6 p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Kredensial API Eksternal</h2>
			<p class="text-xs text-muted-foreground sm:text-sm">
				API Key digunakan oleh sistem billing, e-commerce, atau aplikasi pihak ketiga untuk membuat
				invoice secara terprogram.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={loadApiKeys}
				disabled={isLoading}
				class="gap-1.5"
			>
				<RefreshCw class="h-3.5 w-3.5 {isLoading ? 'animate-spin' : ''}" />
				<span>Perbarui</span>
			</Button>
			<Button size="sm" onclick={() => (isCreateOpen = true)} class="gap-1.5">
				<Plus class="h-3.5 w-3.5" />
				<span>Buat API Key Baru</span>
			</Button>
		</div>
	</div>

	<!-- Table Card -->
	<Card.Root class="border-border/60">
		<Table.Root>
			<Table.Header>
				<Table.Row class="hover:bg-transparent">
					<Table.Head>Nama Kunci</Table.Head>
					<Table.Head>Prefix Kunci</Table.Head>
					<Table.Head>Scope Izin</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head>Terakhir Digunakan</Table.Head>
					<Table.Head>Dibuat</Table.Head>
					<Table.Head class="text-right">Aksi</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if apiKeys.length > 0}
					{#each apiKeys as k (k.id)}
						<Table.Row class="transition-colors hover:bg-muted/40">
							<Table.Cell class="text-xs font-semibold">
								<div class="flex items-center gap-2">
									<Key class="h-3.5 w-3.5 shrink-0 text-primary" />
									<span>{k.name}</span>
								</div>
							</Table.Cell>

							<Table.Cell class="font-mono text-xs text-muted-foreground">
								{k.key_prefix}••••••••
							</Table.Cell>

							<Table.Cell>
								<Badge variant="outline" class="font-mono text-[10px]">{k.scope}</Badge>
							</Table.Cell>

							<Table.Cell>
								<Badge variant={k.is_active ? 'default' : 'secondary'} class="text-[10px]">
									{k.is_active ? 'AKTIF' : 'REVOKED'}
								</Badge>
							</Table.Cell>

							<Table.Cell class="text-xs text-muted-foreground">
								{formatDate(k.last_used_at || '')}
							</Table.Cell>

							<Table.Cell class="text-xs text-muted-foreground">
								{formatDate(k.created_at)}
							</Table.Cell>

							<Table.Cell class="text-right">
								{#if k.is_active}
									<Button
										variant="ghost"
										size="sm"
										class="text-xs text-destructive hover:bg-destructive/10"
										onclick={() => revokeKey(k.id, k.name)}
									>
										Revoke
									</Button>
								{:else}
									<span class="text-xs text-muted-foreground italic">-</span>
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				{:else}
					<Table.Row>
						<Table.Cell colspan={7} class="h-28 text-center text-xs text-muted-foreground">
							{isLoading ? 'Memuat API Keys...' : 'Belum ada API Key yang dibuat.'}
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
		</Table.Root>
	</Card.Root>
</main>

<!-- Create API Key Dialog -->
<Dialog.Root bind:open={isCreateOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-base">Buat API Key Baru</Dialog.Title>
			<Dialog.Description class="text-xs">
				Kunci rahasia untuk memanggil endpoint publik pembuatan invoice.
			</Dialog.Description>
		</Dialog.Header>

		<form onsubmit={handleCreateKey} class="space-y-4 py-2 text-xs">
			<Field.Root>
				<Field.Label class="font-semibold">Nama Kunci (Label)</Field.Label>
				<Input
					placeholder="Contoh: Server Backend Toko Online"
					bind:value={keyName}
					required
					class="mt-1 h-8 text-xs"
				/>
			</Field.Root>

			<Field.Root>
				<Field.Label class="font-semibold">Scope Izin</Field.Label>
				<select
					bind:value={keyScope}
					class="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs"
				>
					<option value="all">all (Akses Penuh Public API)</option>
					<option value="invoices">invoices (Hanya Buat & Cek Invoice)</option>
				</select>
			</Field.Root>

			<Dialog.Footer class="pt-2">
				<Button type="button" variant="outline" size="sm" onclick={() => (isCreateOpen = false)}>
					Batal
				</Button>
				<Button type="submit" size="sm" disabled={isSubmitting}>
					{isSubmitting ? 'Membuat...' : 'Buat API Key'}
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
				<span>API Key Berhasil Dibuat!</span>
			</Dialog.Title>
			<Dialog.Description class="text-xs">
				Simpan API Key ini sekarang di tempat yang aman. Kunci rahasia ini tidak akan pernah
				ditampilkan kembali!
			</Dialog.Description>
		</Dialog.Header>

		{#if createdKeyInfo}
			<div class="space-y-3 py-2 text-xs">
				<div
					class="rounded-lg border bg-muted p-3 font-mono text-xs font-bold break-all text-primary select-all"
				>
					{createdKeyInfo.api_key}
				</div>

				<p class="text-[11px] leading-relaxed text-muted-foreground">
					Sertakan API key ini pada header <code>X-API-Key: {createdKeyInfo.api_key}</code> atau
					<code>Authorization: Bearer {createdKeyInfo.api_key}</code>.
				</p>
			</div>

			<Dialog.Footer>
				<Button
					size="sm"
					class="gap-1.5"
					onclick={() => {
						copyToClipboard(createdKeyInfo!.api_key);
						isSecretOpen = false;
					}}
				>
					<Copy class="h-3.5 w-3.5" />
					<span>Salin & Selesai</span>
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
