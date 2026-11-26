<script lang="ts">
	import type { BasketItem, Product } from '$lib/basket';
	import type { Chain } from '$lib/product_score';

	let {
		basket = $bindable(),
		products,
		chains = []
	}: { basket: BasketItem[]; products: Product[]; chains?: Chain[] } = $props();

	interface CategoryGroup {
		category: string;
		products: Product[];
	}

	let groups = $derived(groupByCategory(products));

	// One chain per product in the current dataset; the first match is used if a
	// product ever ends up with more than one.
	let chainByProductId = $derived.by(() => {
		const map = new Map<string, Chain>();
		for (const chain of chains) {
			if (!map.has(chain.productId)) map.set(chain.productId, chain);
		}
		return map;
	});

	function tracedBadge(productId: string): string | null {
		const chain = chainByProductId.get(productId);
		if (!chain) return null;
		const total = chain.stages.length;
		const known = chain.stages.filter((s) => s.known).length;
		return `traced ${known}/${total}`;
	}

	function groupByCategory(list: Product[]): CategoryGroup[] {
		const byCategory = new Map<string, Product[]>();
		for (const product of list) {
			const existing = byCategory.get(product.category) ?? [];
			existing.push(product);
			byCategory.set(product.category, existing);
		}
		return [...byCategory.entries()]
			.sort((a, b) => a[0].localeCompare(b[0]))
			.map(([category, categoryProducts]) => ({
				category,
				products: [...categoryProducts].sort((a, b) => a.name.localeCompare(b.name))
			}));
	}

	function categoryLabel(category: string): string {
		return category.charAt(0).toUpperCase() + category.slice(1);
	}

	function quantityFor(productId: string): number {
		return basket.find((item) => item.productId === productId)?.quantity ?? 0;
	}

	function increment(productId: string) {
		const existing = basket.find((item) => item.productId === productId);
		if (existing) {
			basket = basket.map((item) =>
				item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
			);
		} else {
			basket = [...basket, { productId, quantity: 1 }];
		}
	}

	function decrement(productId: string) {
		const existing = basket.find((item) => item.productId === productId);
		if (!existing) return;
		if (existing.quantity <= 1) {
			basket = basket.filter((item) => item.productId !== productId);
		} else {
			basket = basket.map((item) =>
				item.productId === productId ? { ...item, quantity: item.quantity - 1 } : item
			);
		}
	}
</script>

<div class="picker">
	{#each groups as group (group.category)}
		<div class="category">
			<h3>{categoryLabel(group.category)}</h3>
			<ul class="products">
				{#each group.products as product (product.id)}
					<li class="product">
						<div class="name-group">
							<span class="name">{product.name}</span>
							{#if tracedBadge(product.id)}
								<span class="traced-badge">{tracedBadge(product.id)}</span>
							{/if}
						</div>
						<div class="qty-controls">
							<button
								type="button"
								class="qty-btn"
								onclick={() => decrement(product.id)}
								disabled={quantityFor(product.id) === 0}
								aria-label={`Remove one ${product.name}`}
							>
								-
							</button>
							<span class="qty" data-testid={`qty-${product.id}`}>{quantityFor(product.id)}</span>
							<button
								type="button"
								class="qty-btn"
								onclick={() => increment(product.id)}
								aria-label={`Add one ${product.name}`}
							>
								+
							</button>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	.picker {
		display: grid;
		gap: 1.25rem;
	}

	.category h3 {
		margin: 0 0 0.5rem;
		font-size: 0.95rem;
	}

	.products {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.product {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.4rem;
		padding: 0.4rem 0.6rem;
		background: var(--color-card-bg);
	}

	.name-group {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem;
		min-width: 0;
	}

	.name {
		min-width: 0;
	}

	.traced-badge {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.05rem 0.5rem;
		font-size: 0.72rem;
		color: var(--color-muted);
		white-space: nowrap;
	}

	.qty-controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-shrink: 0;
	}

	.qty-btn {
		width: 1.8rem;
		height: 1.8rem;
		border-radius: 0.3rem;
		border: 1px solid var(--color-border);
		background: var(--color-bg);
		color: var(--color-fg);
		cursor: pointer;
		font-weight: 700;
		line-height: 1;
	}

	.qty-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.qty {
		min-width: 1.2rem;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
</style>
