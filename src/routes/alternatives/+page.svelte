<script lang="ts">
	import { CRITERIA, defaultWeights, type CriterionId } from '$lib/criteria';
	import { combinedScore, type Rating, type Source } from '$lib/scoring';
	import providersData from '$lib/data/providers.json';
	import { base } from '$app/paths';
	import RatingDetails from '$lib/components/rating_details.svelte';

	interface Provider {
		id: string;
		name: string;
		category: string;
		url: string;
		model: string;
		vienna: { delivery: boolean; pickup: boolean; note: string };
		ratings: Rating[];
		summary: string;
	}

	const providers = providersData as Provider[];
	const weights = defaultWeights();

	const CATEGORIES: { id: string; label: string; intro: string }[] = [
		{
			id: 'farm-box',
			label: 'Farm boxes',
			intro: 'A weekly box of produce, tied to one named farm or kitchen, delivered to the door or a pickup point.'
		},
		{
			id: 'farmers-market',
			label: 'Farmers markets',
			intro: "A physical market where growers sell what they picked, not what a chain's buyer ordered."
		},
		{
			id: 'neighborhood-farm',
			label: 'Neighborhood farms and coops',
			intro: 'Membership-based farms and buying collectives where you share the harvest and the risk, not just buy the result.'
		},
		{
			id: 'supermarket-delivery',
			label: 'Supermarket delivery',
			intro: "A conventional supermarket's range, brought to the door instead of carried home."
		},
		{
			id: 'click-collect',
			label: 'Click and collect',
			intro: 'Order online, collect in person; skips the delivery van but not the supermarket range.'
		},
		{
			id: 'food-rescue',
			label: 'Food rescue',
			intro: 'Surplus food already made or grown, sold cheap shortly before it would otherwise be thrown out.'
		},
		{
			id: 'delivery-service',
			label: 'Delivery services',
			intro: 'On-demand couriers moving meals and groceries from local restaurants and shops to the door.'
		}
	];

	function ratingFor(provider: Provider, criterionId: CriterionId) {
		return provider.ratings.find((r) => r.criterionId === criterionId);
	}

	function sourcesFor(provider: Provider): Source[] {
		const seen = new Set<string>();
		const out: Source[] = [];
		for (const rating of provider.ratings) {
			for (const source of rating.sources) {
				if (!seen.has(source.url)) {
					seen.add(source.url);
					out.push(source);
				}
			}
		}
		return out;
	}

	function byCategory(categoryId: string) {
		return providers.filter((p) => p.category === categoryId);
	}

	function cellStyle(score: number | undefined) {
		if (score === undefined) return '';
		// Scaled to a 0-50% mix (not the raw 0-100% score) so the highest-scoring cells still
		// hold >= 4.5:1 text contrast in both light and dark mode. Verified: at 100% mix, text-on-
		// accent contrast is 2.91:1 (light) / 1.81:1 (dark); at the 50% cap used here it is
		// 7.46:1 (light) / 4.99:1 (dark). Full 0-100 score gradation is preserved, just compressed.
		const pct = Math.max(0, Math.min(100, score)) * 0.5;
		return `background: color-mix(in oklab, var(--color-accent) ${pct}%, var(--color-card-bg));`;
	}
</script>

<svelte:head>
	<title>Alternatives: Ideal Groceries</title>
</svelte:head>

<h1>Alternatives</h1>

<p>
	Ten-plus ways to buy groceries in Vienna outside the mainstream supermarket aisle, grouped by
	how they work. Each score below is the same weighted combination the
	<a href={`${base}/tool/`}>tool</a> computes, using the default criteria weights.
</p>

<section class="matrix-section">
	<h2>Providers by criteria</h2>
	<div class="matrix-scroll">
		<table class="matrix">
			<thead>
				<tr>
					<th class="corner">Provider</th>
					{#each CRITERIA as criterion (criterion.id)}
						<th>{criterion.label}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each providers as provider (provider.id)}
					<tr>
						<th scope="row">{provider.name}</th>
						{#each CRITERIA as criterion (criterion.id)}
							{@const rating = ratingFor(provider, criterion.id)}
							<td style={cellStyle(rating?.score)} title={rating?.note ?? 'Not rated'}>
								{rating ? rating.score : ''}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="matrix-note">Scores reflect default weights. Adjust them in the tool.</p>
</section>

{#each CATEGORIES as category (category.id)}
	{@const items = byCategory(category.id)}
	{#if items.length}
		<section class="category">
			<h2>{category.label}</h2>
			<p class="intro">{category.intro}</p>
			<div class="cards">
				{#each items as provider (provider.id)}
					{@const scored = combinedScore(provider.ratings, weights)}
					<article class="card">
						<h3><a href={provider.url}>{provider.name}</a></h3>
						<p class="model">{provider.model}</p>
						<div class="badges">
							{#if provider.vienna.delivery}<span class="badge">Delivery</span>{/if}
							{#if provider.vienna.pickup}<span class="badge">Pickup</span>{/if}
							<span
								class="badge score"
								title={`${Math.round(scored.coverage * 100)}% of criteria weight rated`}
							>
								Score {Math.round(scored.score)}
							</span>
						</div>
						<p class="vienna-note">{provider.vienna.note}</p>
						<p>{provider.summary}</p>
						<ul class="sources">
							{#each sourcesFor(provider) as source (source.url)}
								<li>
									<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
								</li>
							{/each}
						</ul>
						<RatingDetails ratings={provider.ratings} />
					</article>
				{/each}
			</div>
		</section>
	{/if}
{/each}

<style>
	.matrix-section {
		margin-top: 1.5rem;
	}

	.matrix-scroll {
		overflow-x: auto;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		margin-top: 0.75rem;
	}

	table.matrix {
		border-collapse: collapse;
		font-size: 0.8rem;
		white-space: nowrap;
	}

	table.matrix th,
	table.matrix td {
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid var(--color-border);
		text-align: center;
	}

	table.matrix thead th {
		position: sticky;
		top: 0;
		background: var(--color-bg);
		font-weight: 600;
		vertical-align: bottom;
	}

	table.matrix th.corner {
		text-align: left;
	}

	table.matrix tbody th {
		position: sticky;
		left: 0;
		background: var(--color-bg);
		text-align: left;
		font-weight: 500;
		white-space: nowrap;
	}

	table.matrix td {
		color: var(--color-fg);
	}

	.matrix-note {
		margin: 0.5rem 0 0;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.category {
		margin-top: 2.5rem;
	}

	.intro {
		color: var(--color-muted);
		margin-top: 0.25rem;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
		gap: 1rem;
		margin-top: 1rem;
	}

	.card {
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 1rem;
		background: var(--color-card-bg);
		display: flex;
		flex-direction: column;
	}

	.card h3 {
		margin: 0 0 0.15rem;
	}

	.model {
		margin: 0 0 0.6rem;
		font-size: 0.95rem;
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.6rem;
	}

	.badge {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.15rem 0.6rem;
		font-size: 0.8rem;
		color: var(--color-fg);
	}

	.badge.score {
		font-weight: 600;
		border-color: var(--color-accent);
		color: var(--color-accent);
	}

	.vienna-note {
		font-size: 0.85rem;
		color: var(--color-muted);
		margin: 0 0 0.6rem;
	}

	.sources {
		list-style: none;
		margin: 0.75rem 0 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.2rem;
	}
</style>
