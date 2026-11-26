<script lang="ts">
	import { onMount } from 'svelte';
	import { CRITERIA, defaultWeights, type Weights } from '$lib/criteria';
	import { rank, type Rating } from '$lib/scoring';
	import providersData from '$lib/data/providers.json';
	import supermarketsData from '$lib/data/supermarkets.json';
	import productsData from '$lib/data/products.json';
	import provenanceData from '$lib/data/provenance.json';
	import { loadWeights, saveWeights, resetWeights } from '$lib/weights_store';
	import WeightSliders from '$lib/components/weight_sliders.svelte';
	import BasketBuilder from '$lib/components/basket_builder.svelte';
	import RatingDetails from '$lib/components/rating_details.svelte';
	import { analyzeBasket, type BasketItem, type Product, type ProviderRatings } from '$lib/basket';
	import { basketText, mailtoHref, whatsappHref } from '$lib/basket_export';
	import { effectiveRatings, traceabilityShare, type Chain } from '$lib/product_score';

	interface ListItem {
		id: string;
		name: string;
		category: string;
		ratings: Rating[];
	}

	const CATEGORY_LABELS: Record<string, string> = {
		'farm-box': 'Farm box',
		'farmers-market': 'Farmers market',
		'neighborhood-farm': 'Neighborhood farm',
		'supermarket-delivery': 'Supermarket delivery',
		'click-collect': 'Click and collect',
		'food-rescue': 'Food rescue',
		'delivery-service': 'Delivery service',
		supermarket: 'Supermarket'
	};

	const providerItems: ListItem[] = (
		providersData as { id: string; name: string; category: string; ratings: Rating[] }[]
	).map((p) => ({ id: p.id, name: p.name, category: p.category, ratings: p.ratings }));

	const marketItems: ListItem[] = (
		supermarketsData as { id: string; name: string; ratings: Rating[] }[]
	).map((m) => ({ id: m.id, name: m.name, category: 'supermarket', ratings: m.ratings }));

	const items: ListItem[] = [...providerItems, ...marketItems];

	function categoryLabel(category: string): string {
		return CATEGORY_LABELS[category] ?? category;
	}

	let weights = $state<Weights>(defaultWeights());
	let hydrated = $state(false);

	// products.json (Task 2) and providerRatings (11 providers.json entries plus the 4
	// canonical chains billa/spar/stroeck/hofer, which already carry those ids in
	// supermarkets.json) feed the basket engine below.
	const products: Product[] = productsData as Product[];
	const providerRatings: ProviderRatings[] = items;
	const productIds = new Set(products.map((p) => p.id));
	const chains: Chain[] = provenanceData.chains as Chain[];

	function chainFor(productId: string, providerId: string): Chain | undefined {
		return chains.find((c) => c.productId === productId && c.providerId === providerId);
	}

	const BASKET_STORAGE_KEY = 'ideal-groceries:basket';

	/** Loads the basket from localStorage, dropping unknown products and invalid
	 * quantities. Falls back to an empty basket on any parse error or when storage
	 * is unavailable, mirroring weights_store's load/save pattern. */
	function loadBasket(): BasketItem[] {
		try {
			const raw = globalThis.localStorage?.getItem(BASKET_STORAGE_KEY);
			if (!raw) return [];
			const parsed = JSON.parse(raw);
			if (!Array.isArray(parsed)) return [];
			const result: BasketItem[] = [];
			for (const entry of parsed) {
				if (
					entry &&
					typeof entry.productId === 'string' &&
					productIds.has(entry.productId) &&
					typeof entry.quantity === 'number' &&
					Number.isInteger(entry.quantity) &&
					entry.quantity > 0
				) {
					result.push({ productId: entry.productId, quantity: entry.quantity });
				}
			}
			return result;
		} catch {
			return [];
		}
	}

	function saveBasket(items: BasketItem[]): void {
		try {
			globalThis.localStorage?.setItem(BASKET_STORAGE_KEY, JSON.stringify(items));
		} catch {
			// no-throw: storage may be unavailable (private browsing, quota, SSR)
		}
	}

	let basket = $state<BasketItem[]>([]);

	onMount(() => {
		weights = loadWeights();
		basket = loadBasket();
		hydrated = true;
	});

	$effect(() => {
		if (!hydrated) return;
		// Reading `weights` here makes this effect rerun on every change.
		saveWeights(weights);
	});

	$effect(() => {
		if (!hydrated) return;
		// Reading `basket` here makes this effect rerun on every change.
		saveBasket(basket);
	});

	const ranked = $derived(rank(items, weights));
	const analysis = $derived(analyzeBasket(basket, products, providerRatings, weights, chains));
	const exportText = $derived(basketText(analysis, basket, products));

	const nameByProviderId = $derived(new Map(items.map((item) => [item.id, item])));

	function providerName(providerId: string): string {
		return nameByProviderId.get(providerId)?.name ?? providerId;
	}

	function breakEvenSentence(): string {
		if (analysis.split.providers.length === 0) return '';
		if (analysis.breakEven.extraProviders === 0) {
			return 'The split plan uses a single shop here, so no split penalty applies.';
		}
		if (!analysis.bestSingle && analysis.singles.length === 0) {
			// No rated shop (full or partial) covers anything in the basket, so there is
			// no single-shop baseline to compare the split against; do not fabricate one.
			return '';
		}
		const { extraCost, scoreDelta, extraProviders, penaltyApplied } = analysis.breakEven;
		const shopsWord = analysis.split.providers.length === 1 ? 'shop' : 'shops';
		const scorePart =
			scoreDelta >= 0
				? `scores ${Math.round(scoreDelta)} points higher`
				: `scores ${Math.round(Math.abs(scoreDelta))} points lower (a single shop wins here)`;
		const costPart =
			extraCost >= 0
				? `costs EUR ${Math.abs(extraCost).toFixed(2)} more`
				: `costs EUR ${Math.abs(extraCost).toFixed(2)} less`;
		const comparisonLabel = analysis.bestSingle ? 'a single shop' : 'the best partial single shop';
		const tripsWord = extraProviders === 1 ? 'trip' : 'trips';
		return `Splitting across ${analysis.split.providers.length} ${shopsWord} ${scorePart} and ${costPart} than ${comparisonLabel}; the split penalty of ${penaltyApplied} points for ${extraProviders} extra ${tripsWord} is already included.`;
	}

	function itemsForProvider(
		providerId: string
	): { productId: string; name: string; quantity: number }[] {
		const productById = new Map(products.map((p) => [p.id, p]));
		return basket
			.filter((item) => analysis.split.assignments[item.productId] === providerId)
			.map((item) => ({
				productId: item.productId,
				name: productById.get(item.productId)?.name ?? item.productId,
				quantity: item.quantity
			}));
	}

	/** Chain-derived ratings for one basket line, using the same (productId, providerId)
	 * match the engine used to score it. Returns undefined when no chain covers this
	 * exact product+provider pairing (the picker badge is product-level only). */
	function chainRatingsForItem(productId: string, providerId: string): Rating[] | undefined {
		const chain = chainFor(productId, providerId);
		if (!chain) return undefined;
		const providerItem = nameByProviderId.get(providerId);
		if (!providerItem) return undefined;
		return effectiveRatings(providerItem.ratings, chain);
	}

	function traceabilityPercentForItem(productId: string, providerId: string): number | null {
		const chain = chainFor(productId, providerId);
		if (!chain) return null;
		return Math.round(traceabilityShare(chain) * 100);
	}

	function orderUrlForProvider(providerId: string): string | null {
		for (const item of basket) {
			if (analysis.split.assignments[item.productId] !== providerId) continue;
			const product = products.find((p) => p.id === item.productId);
			const offer = product?.offers.find((o) => o.providerId === providerId);
			if (offer?.orderUrl) return offer.orderUrl;
		}
		return null;
	}

	let copyStatus = $state('');
	let copyFallbackVisible = $state(false);

	async function handleCopy() {
		try {
			if (!navigator.clipboard) throw new Error('clipboard unavailable');
			await navigator.clipboard.writeText(exportText);
			copyStatus = 'Copied to clipboard.';
			copyFallbackVisible = false;
		} catch {
			copyStatus = 'Could not copy automatically. Select and copy the text below.';
			copyFallbackVisible = true;
		}
	}

	function handleReset() {
		weights = resetWeights();
	}
</script>

<svelte:head>
	<title>Tool: Ideal Groceries</title>
</svelte:head>

<h1>Tool</h1>

<p>
	Adjust how much each criterion matters to you. The ranked list updates live as you move the
	sliders. Your weights are saved in this browser only.
</p>

<div class="tool-layout">
	<section class="sliders-panel" aria-label="Criteria weights">
		<h2>Weights</h2>
		<WeightSliders bind:weights onReset={handleReset} />
	</section>

	<section class="results-panel" aria-label="Ranked providers">
		<h2>Ranked</h2>
		<ol class="ranked-list">
			{#each ranked as item, index (item.id)}
				<li class="ranked-item">
					<span class="rank">{index + 1}</span>
					<div class="details">
						<div class="details-head">
							<span class="name">{item.name}</span>
							<span class="chip">{categoryLabel(item.category)}</span>
						</div>
						<div class="stats">
							<span class="score">Score {Math.round(item.score)}</span>
							<span class="coverage">rated {item.ratings.length} of {CRITERIA.length} criteria</span>
						</div>
					</div>
				</li>
			{/each}
		</ol>
	</section>
</div>

<section class="basket-section" aria-label="Basket">
	<h2>Basket</h2>
	<p>
		Add items to build a basket, then compare buying everything from one shop against splitting
		it across the shops that score best for each item.
	</p>

	<div class="basket-layout">
		<div class="picker-panel">
			<h3>Products</h3>
			<BasketBuilder bind:basket {products} {chains} />
		</div>

		<div class="analysis-panel">
			<h3>Analysis</h3>
			{#if basket.length === 0}
				<p class="hint">Add items to your basket to see the break-even analysis.</p>
			{:else}
				<p class="trace-note">
					Products with traced chains are scored from the chain itself; unknown stages pull
					those scores toward neutral 50.
				</p>

				{#if analysis.bestSingle}
					<p>
						Best single shop: <strong>{analysis.bestSingle.name}</strong> covers all {analysis
							.bestSingle.totalItems} items, score {Math.round(analysis.bestSingle.score)}, cost
						EUR {analysis.bestSingle.cost.toFixed(2)}.
					</p>
				{:else if analysis.singles.length > 0}
					<p>
						No single shop carries every item in your basket. The highest-scoring shop that
						carries part of it is
						<strong>{analysis.singles[0].name}</strong>, covering {analysis.singles[0]
							.itemsCovered} of {analysis.singles[0].totalItems} items, score
						{Math.round(analysis.singles[0].score)}, cost EUR {analysis.singles[0].cost.toFixed(2)}.
					</p>
				{:else}
					<p>No rated shop covers any item in your basket yet.</p>
				{/if}

				<p>
					Split across shops: {analysis.split.providers.length} shop(s), score
					{Math.round(analysis.split.score)}, cost EUR {analysis.split.cost.toFixed(2)}.
				</p>

				{#if breakEvenSentence()}
					<p class="break-even">{breakEvenSentence()}</p>
				{/if}

				<div class="provider-groups">
					{#each analysis.split.providers as providerId (providerId)}
						{@const providerItem = nameByProviderId.get(providerId)}
						{@const orderUrl = orderUrlForProvider(providerId)}
						<div class="provider-group">
							<div class="provider-head">
								<span class="provider-name">{providerName(providerId)}</span>
								{#if orderUrl}
									<a class="order-link" href={orderUrl} target="_blank" rel="noopener noreferrer">
										Order at {providerName(providerId)}
									</a>
								{/if}
							</div>
							<ul class="assigned-items">
								{#each itemsForProvider(providerId) as line (line.productId)}
									{@const tracePercent = traceabilityPercentForItem(line.productId, providerId)}
									{@const chainRatings = chainRatingsForItem(line.productId, providerId)}
									<li class="assigned-item">
										<div class="assigned-item-head">
											<span>{line.name} x{line.quantity}</span>
											{#if tracePercent !== null}
												<span class="trace-badge">traceability {tracePercent}</span>
											{/if}
										</div>
										{#if chainRatings}
											<RatingDetails ratings={chainRatings} />
										{/if}
									</li>
								{/each}
							</ul>
							{#if providerItem}
								<RatingDetails ratings={providerItem.ratings} />
							{/if}
						</div>
					{/each}
				</div>

				<div class="export-row">
					<h4>Export basket</h4>
					<div class="export-buttons">
						<a class="export-btn" href={mailtoHref(exportText)}>Email</a>
						<a class="export-btn" href={whatsappHref(exportText)} target="_blank" rel="noopener noreferrer"
							>WhatsApp</a
						>
						<button type="button" class="export-btn" onclick={handleCopy}>Copy</button>
					</div>
					{#if copyStatus}
						<p class="copy-status">{copyStatus}</p>
					{/if}
					{#if copyFallbackVisible}
						<textarea class="copy-fallback" readonly value={exportText} aria-label="Basket order text"
						></textarea>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</section>

<p class="footnote">
	Weights stay in your browser. Break-even analysis below compares your basket across shops.
</p>

<style>
	.tool-layout {
		display: grid;
		gap: 2rem;
		margin-top: 1.5rem;
	}

	@media (min-width: 48rem) {
		.tool-layout {
			grid-template-columns: 20rem 1fr;
			align-items: start;
		}
	}

	.sliders-panel h2,
	.results-panel h2 {
		margin-top: 0;
	}

	.ranked-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}

	.ranked-item {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 0.6rem 0.85rem;
		background: var(--color-card-bg);
	}

	.rank {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--color-muted);
		min-width: 1.5rem;
	}

	.details {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		min-width: 0;
		flex: 1;
	}

	.details-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.name {
		font-weight: 600;
	}

	.chip {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.1rem 0.6rem;
		font-size: 0.78rem;
		color: var(--color-fg);
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.score {
		font-weight: 600;
		color: var(--color-accent);
	}

	.footnote {
		margin-top: 2rem;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.basket-section {
		margin-top: 2.5rem;
		border-top: 1px solid var(--color-border);
		padding-top: 1.5rem;
	}

	.basket-section h2 {
		margin-top: 0;
	}

	.basket-layout {
		display: grid;
		gap: 2rem;
		margin-top: 1rem;
	}

	@media (min-width: 48rem) {
		.basket-layout {
			grid-template-columns: 20rem 1fr;
			align-items: start;
		}
	}

	.picker-panel h3,
	.analysis-panel h3 {
		margin-top: 0;
	}

	.hint {
		color: var(--color-muted);
	}

	.break-even {
		font-weight: 600;
	}

	.provider-groups {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin-top: 1rem;
	}

	.provider-group {
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 0.75rem 0.9rem;
		background: var(--color-card-bg);
	}

	.provider-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.provider-name {
		font-weight: 700;
	}

	.order-link {
		color: var(--color-accent);
		font-size: 0.85rem;
	}

	.assigned-items {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		font-size: 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.assigned-item-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.trace-badge {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.05rem 0.55rem;
		font-size: 0.75rem;
		color: var(--color-muted);
		white-space: nowrap;
	}

	.trace-note {
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.export-row {
		margin-top: 1.5rem;
		border-top: 1px solid var(--color-border);
		padding-top: 1rem;
	}

	.export-row h4 {
		margin: 0 0 0.5rem;
		font-size: 0.9rem;
	}

	.export-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.export-btn {
		display: inline-block;
		border: 1px solid var(--color-border);
		border-radius: 0.4rem;
		padding: 0.4rem 0.9rem;
		background: var(--color-bg);
		color: var(--color-fg);
		text-decoration: none;
		font: inherit;
		cursor: pointer;
	}

	.copy-status {
		margin: 0.5rem 0 0;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.copy-fallback {
		margin-top: 0.5rem;
		width: 100%;
		min-height: 6rem;
		font-family: inherit;
		font-size: 0.85rem;
		border: 1px solid var(--color-border);
		border-radius: 0.4rem;
		background: var(--color-bg);
		color: var(--color-fg);
		padding: 0.5rem;
		box-sizing: border-box;
	}
</style>
