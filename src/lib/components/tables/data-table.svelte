<script lang="ts" generics="TData, TValue">
	import {
		type ColumnDef,
		type SortingState,
		type ColumnFiltersState,
		type OnChangeFn,
		getCoreRowModel,
		getPaginationRowModel,
		getSortedRowModel,
		getFilteredRowModel,
		createSvelteTable,
		flexRender
	} from '@tanstack/svelte-table';
	import * as Table from '$lib/components/ui/table';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { Search } from '@lucide/svelte';

	let {
		data,
		columns,
		searchColumn,
		searchPlaceholder = 'Filter records...',
		pageSize = 10
	}: {
		data: TData[];
		columns: ColumnDef<TData, TValue>[];
		searchColumn?: string;
		searchPlaceholder?: string;
		pageSize?: number;
	} = $props();

	let sorting = $state<SortingState>([]);
	let columnFilters = $state<ColumnFiltersState>([]);
	let globalFilter = $state('');

	const setSorting: OnChangeFn<SortingState> = (updater) => {
		if (typeof updater === 'function') {
			sorting = updater(sorting);
		} else {
			sorting = updater;
		}
	};

	const setColumnFilters: OnChangeFn<ColumnFiltersState> = (updater) => {
		if (typeof updater === 'function') {
			columnFilters = updater(columnFilters);
		} else {
			columnFilters = updater;
		}
	};

	const table = createSvelteTable({
		get data() {
			return data;
		},
		get columns() {
			return columns;
		},
		state: {
			get sorting() {
				return sorting;
			},
			get columnFilters() {
				return columnFilters;
			},
			get globalFilter() {
				return globalFilter;
			}
		},
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		initialState: {
			pagination: {
				pageSize: 10
			}
		}
	});

	$effect(() => {
		$table.setPageSize(pageSize);
	});

	let searchValue = $derived(
		searchColumn
			? ($table.getColumn(searchColumn)?.getFilterValue() as string) ?? ''
			: globalFilter
	);

	function onSearchInput(e: Event) {
		const target = e.target as HTMLInputElement;
		if (searchColumn) {
			$table.getColumn(searchColumn)?.setFilterValue(target.value);
		} else {
			globalFilter = target.value;
		}
	}
</script>

<div class="space-y-4">
	<!-- Filter bar -->
	<div class="flex items-center justify-between gap-4">
		<div class="relative w-full max-w-sm">
			<Search class="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
			<Input
				placeholder={searchPlaceholder}
				value={searchValue}
				oninput={onSearchInput}
				class="pl-9"
			/>
		</div>
	</div>

	<!-- Table -->
	<div class="border-border bg-card rounded-md border">
		<Table.Root>
			<Table.Header>
				{#each $table.getHeaderGroups() as headerGroup (headerGroup.id)}
					<Table.Row>
						{#each headerGroup.headers as header (header.id)}
							<Table.Head>
								{#if !header.isPlaceholder}
									{@const HeaderComponent = flexRender(header.column.columnDef.header, header.getContext())}
									{#if typeof HeaderComponent === 'function'}
										<HeaderComponent />
									{:else}
										{HeaderComponent}
									{/if}
								{/if}
							</Table.Head>
						{/each}
					</Table.Row>
				{/each}
			</Table.Header>
			<Table.Body>
				{#if $table.getRowModel().rows?.length}
					{#each $table.getRowModel().rows as row (row.id)}
						<Table.Row data-state={row.getIsSelected() && 'selected'}>
							{#each row.getVisibleCells() as cell (cell.id)}
								<Table.Cell>
									{@const CellComponent = flexRender(cell.column.columnDef.cell, cell.getContext())}
									{#if typeof CellComponent === 'function'}
										<CellComponent />
									{:else}
										{CellComponent}
									{/if}
								</Table.Cell>
							{/each}
						</Table.Row>
					{/each}
				{:else}
					<Table.Row>
						<Table.Cell colspan={columns.length} class="h-24 text-center">
							<span class="text-muted-foreground">Tidak ada data ditemukan.</span>
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
		</Table.Root>
	</div>

	<!-- Pagination footer -->
	<div class="flex items-center justify-between px-2">
		<div class="text-muted-foreground text-xs">
			Menampilkan {$table.getRowModel().rows.length} dari {data.length} baris
		</div>
		<div class="flex items-center space-x-2">
			<Button
				variant="outline"
				size="sm"
				onclick={() => $table.previousPage()}
				disabled={!$table.getCanPreviousPage()}
			>
				Sebelumnya
			</Button>
			<div class="text-xs font-medium">
				Halaman {$table.getState().pagination.pageIndex + 1} dari {Math.max(1, $table.getPageCount())}
			</div>
			<Button
				variant="outline"
				size="sm"
				onclick={() => $table.nextPage()}
				disabled={!$table.getCanNextPage()}
			>
				Berikutnya
			</Button>
		</div>
	</div>
</div>
