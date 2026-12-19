<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { Button } from '$lib/components/ui/button';
	import { FileCode2, ExternalLink } from '@lucide/svelte';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';

	let { title = 'Dashboard' }: { title?: string } = $props();
	const docsUrl = `${PUBLIC_API_BASE_URL || 'http://localhost:8080'}/docs`;
</script>

<header
	class="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border/60 bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/60"
>
	<Sidebar.Trigger />

	<div class="flex items-center gap-2">
		<h1 class="text-sm font-semibold tracking-tight sm:text-base">{title}</h1>
	</div>

	<div class="ml-auto flex items-center gap-3">
		<div class="hidden items-center gap-1.5 text-xs text-emerald-600 sm:flex dark:text-emerald-400">
			<span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
			<span class="font-medium">Backend Connected</span>
		</div>

		<Button
			variant="outline"
			size="sm"
			class="h-8 gap-1.5 text-xs"
			href={docsUrl}
			target="_blank"
		>
			<FileCode2 class="h-3.5 w-3.5 text-amber-500" />
			<span>API Docs</span>
			<ExternalLink class="h-3 w-3 text-muted-foreground" />
		</Button>
	</div>
</header>
