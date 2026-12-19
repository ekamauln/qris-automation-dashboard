<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { authStore } from '$lib/stores/auth.svelte';
	import {
		LayoutDashboard,
		QrCode,
		ReceiptText,
		BellRing,
		Smartphone,
		Webhook,
		Key,
		ShieldCheck,
		LogOut,
		FileText
	} from '@lucide/svelte';

	const navItems = [
		{
			title: 'Overview',
			href: '/',
			icon: LayoutDashboard
		},
		{
			title: 'Invoices',
			href: '/invoices',
			icon: ReceiptText
		},
		{
			title: 'QRIS Profiles',
			href: '/qris',
			icon: QrCode
		},
		{
			title: 'Payment Events',
			href: '/payment-events',
			icon: BellRing
		},
		{
			title: 'Review Queue',
			href: '/review',
			icon: ShieldCheck
		},
		{
			title: 'Android Devices',
			href: '/devices',
			icon: Smartphone
		},
		{
			title: 'Webhooks',
			href: '/webhooks',
			icon: Webhook
		},
		{
			title: 'API Keys',
			href: '/api-keys',
			icon: Key
		}
	];
</script>

<Sidebar.Root>
	<Sidebar.Header class="border-b border-border/50 p-4">
		<div class="flex items-center gap-3">
			<div
				class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"
			>
				<QrCode class="h-5 w-5" />
			</div>
			<div class="flex flex-col">
				<span class="text-sm font-semibold tracking-tight">Anuku Admin</span>
				<span class="text-xs text-muted-foreground">QRIS Automation</span>
			</div>
		</div>
	</Sidebar.Header>

	<Sidebar.Content class="p-2">
		<Sidebar.Group>
			<Sidebar.GroupLabel
				class="text-xs font-medium tracking-wider text-muted-foreground/70 uppercase"
			>
				Menu Utama
			</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each navItems as item (item.title)}
						{@const isActive =
							item.href === '/'
								? page.url.pathname === '/'
								: page.url.pathname.startsWith(item.href)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton {isActive}>
								{#snippet tooltipContent()}
									{item.title}
								{/snippet}
								<!-- eslint-disable-next-line @typescript-eslint/no-explicit-any -->
								<a href={resolve(item.href as any)} class="flex w-full items-center gap-3">
									<item.icon class="h-4 w-4 shrink-0" />
									<span class="text-sm">{item.title}</span>
								</a>
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>

		<Sidebar.Group class="mt-auto">
			<Sidebar.GroupLabel
				class="text-xs font-medium tracking-wider text-muted-foreground/70 uppercase"
			>
				Developer
			</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<Sidebar.MenuButton>
							<a
								href={`${PUBLIC_API_BASE_URL || 'http://localhost:8080'}/docs`}
								target="_blank"
								rel="noreferrer"
								class="flex w-full items-center gap-3"
							>
								<FileText class="h-4 w-4 shrink-0 text-amber-500" />
								<span class="text-sm">Scalar API Docs</span>
							</a>
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer class="border-t border-border/50 p-3">
		<div class="flex items-center justify-between">
			<div class="flex flex-col truncate">
				<span class="truncate text-xs font-medium">{authStore.user?.name || 'Administrator'}</span>
				<span class="truncate text-[11px] text-muted-foreground"
					>{authStore.user?.email || 'admin@anuku.local'}</span
				>
			</div>
			<button
				type="button"
				onclick={() => authStore.logout()}
				class="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
				title="Keluar"
			>
				<LogOut class="h-4 w-4" />
			</button>
		</div>
	</Sidebar.Footer>
</Sidebar.Root>
