<script lang="ts">
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { z } from 'zod';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { authStore } from '$lib/stores/auth.svelte';
	import { QrCode, Lock, Mail, Loader2, ArrowRight } from '@lucide/svelte';

	const loginSchema = z.object({
		email: z.string().email('Format email tidak valid'),
		password: z.string().min(6, 'Password minimal 6 karakter')
	});

	let email = $state('admin@anuku.local');
	let password = $state('AdminSecret123!');
	let errors = $state<Record<string, string>>({});
	let isLoading = $state(false);

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		errors = {};

		const parseResult = loginSchema.safeParse({ email, password });
		if (!parseResult.success) {
			const formatted = parseResult.error.format();
			if (formatted.email?._errors[0]) errors.email = formatted.email._errors[0];
			if (formatted.password?._errors[0]) errors.password = formatted.password._errors[0];
			return;
		}

		isLoading = true;
		try {
			await authStore.login(email, password);
			toast.success('Login Berhasil', {
				description: 'Selamat datang kembali di Anuku Admin!'
			});
			goto('/');
		} catch (err: any) {
			toast.error('Gagal Masuk', {
				description: err?.message || 'Email atau password salah.'
			});
		} finally {
			isLoading = false;
		}
	}
</script>

<div class="bg-muted/30 flex min-h-screen items-center justify-center p-4">
	<div class="w-full max-w-md space-y-6">
		<div class="text-center space-y-2">
			<div class="bg-primary text-primary-foreground mx-auto flex h-12 w-12 items-center justify-center rounded-xl shadow-md">
				<QrCode class="h-6 w-6" />
			</div>
			<h1 class="text-2xl font-bold tracking-tight">Anuku QRIS Automation</h1>
			<p class="text-muted-foreground text-sm">
				Masuk ke dashboard administrasi otomasi pembayaran
			</p>
		</div>

		<Card.Root class="shadow-lg">
			<Card.Header>
				<Card.Title class="text-lg">Masuk Akun Admin</Card.Title>
				<Card.Description>
					Gunakan kredensial admin yang terdaftar pada sistem
				</Card.Description>
			</Card.Header>

			<form onsubmit={handleSubmit}>
				<Card.Content class="space-y-4">
					<Field.Root>
						<Field.Label class="text-xs font-semibold uppercase tracking-wider">Email Admin</Field.Label>
						<div class="relative mt-1">
							<Mail class="text-muted-foreground absolute top-2.5 left-3 h-4 w-4" />
							<Input
								type="email"
								placeholder="admin@anuku.local"
								bind:value={email}
								disabled={isLoading}
								class="pl-9"
							/>
						</div>
						{#if errors.email}
							<Field.Error class="text-xs mt-1 text-destructive">{errors.email}</Field.Error>
						{/if}
					</Field.Root>

					<Field.Root>
						<Field.Label class="text-xs font-semibold uppercase tracking-wider">Kata Sandi</Field.Label>
						<div class="relative mt-1">
							<Lock class="text-muted-foreground absolute top-2.5 left-3 h-4 w-4" />
							<Input
								type="password"
								placeholder="••••••••"
								bind:value={password}
								disabled={isLoading}
								class="pl-9"
							/>
						</div>
						{#if errors.password}
							<Field.Error class="text-xs mt-1 text-destructive">{errors.password}</Field.Error>
						{/if}
					</Field.Root>
				</Card.Content>

				<Card.Footer class="pt-2">
					<Button type="submit" class="w-full gap-2" disabled={isLoading}>
						{#if isLoading}
							<Loader2 class="h-4 w-4 animate-spin" />
							<span>Memproses...</span>
						{:else}
							<span>Masuk Dashboard</span>
							<ArrowRight class="h-4 w-4" />
						{/if}
					</Button>
				</Card.Footer>
			</form>
		</Card.Root>

		<div class="text-muted-foreground text-center text-xs">
			QRIS Payment Automation Platform • Versi 1.1
		</div>
	</div>
</div>
