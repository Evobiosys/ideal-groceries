<script lang="ts">
	import { CRITERIA, defaultWeights, type CriterionId } from '$lib/criteria';
	import { combinedScore, type Rating } from '$lib/scoring';
	import marketsData from '$lib/data/supermarkets.json';
	import { base } from '$app/paths';
	import RatingDetails from '$lib/components/rating_details.svelte';

	interface GapEntry {
		criterionId: CriterionId;
		gap: string;
	}

	interface Market {
		id: string;
		name: string;
		ownerGroup: string;
		url: string;
		summary: string;
		ratings: Rating[];
		regenerativeAnalysis: string;
		gapToIdeal: GapEntry[];
	}

	const markets = marketsData as Market[];
	const weights = defaultWeights();

	function labelFor(id: CriterionId) {
		return CRITERIA.find((c) => c.id === id)?.label ?? id;
	}

	function orderedRatings(market: Market) {
		return CRITERIA.map((c) => market.ratings.find((r) => r.criterionId === c.id)).filter(
			(r): r is Rating => Boolean(r)
		);
	}

	function barStyle(score: number) {
		const pct = Math.max(0, Math.min(100, score));
		return `width: ${pct}%;`;
	}
</script>

<svelte:head>
	<title>Supermarkets: Ideal Groceries</title>
</svelte:head>

<h1>Supermarkets</h1>

<p>
	"Regenerative relative to our ideal (score 100)" means measuring each chain against the same
	scale the <a href={`${base}/tool/`}>tool</a> uses everywhere else: 100 is a commons- or
	family-rooted enterprise practicing regenerative production, paying and educating its people
	well, sourcing regionally and seasonally, and packaging with reuse over recycling. None of the
	four chains below reach that ideal; the point is to see exactly where each one falls short, not
	to declare a winner. Scores use the tool's default criteria weights.
</p>

{#each markets as market (market.id)}
	{@const scored = combinedScore(market.ratings, weights)}
	<section class="chain">
		<div class="chain-head">
			<h2><a href={market.url}>{market.name}</a></h2>
			<span class="badge score" title={`${Math.round(scored.coverage * 100)}% of criteria weight rated`}>
				Score {Math.round(scored.score)}
			</span>
		</div>
		<p class="owner">{market.ownerGroup}</p>
		<p class="summary">{market.summary}</p>

		<p class="analysis">{market.regenerativeAnalysis}</p>

		<h3>Largest gaps to the ideal</h3>
		<ul class="gaps">
			{#each market.gapToIdeal as gap (gap.criterionId)}
				<li><strong>{labelFor(gap.criterionId)}:</strong> {gap.gap}</li>
			{/each}
		</ul>

		<h3>Criteria</h3>
		<ul class="bars">
			{#each orderedRatings(market) as rating (rating.criterionId)}
				<li>
					<div class="bar-row">
						<span class="bar-label">{labelFor(rating.criterionId)}</span>
						<span class="bar-track">
							<span class="bar-fill" style={barStyle(rating.score)}></span>
						</span>
						<span class="bar-score">{rating.score}</span>
					</div>
					<p class="bar-note">{rating.note}</p>
					<ul class="sources">
						{#each rating.sources as source (source.url)}
							<li>
								<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
							</li>
						{/each}
					</ul>
				</li>
			{/each}
		</ul>

		<RatingDetails ratings={market.ratings} />
	</section>
{/each}

<section class="reading-order">
	<p>
		Reading order: Hofer appears last deliberately: cheapest and most convenient deserves the
		hardest look.
	</p>
</section>

<style>
	.chain {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
	}

	.chain:first-of-type {
		margin-top: 2rem;
	}

	.chain-head {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.chain-head h2 {
		margin: 0;
	}

	.badge {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.15rem 0.6rem;
		font-size: 0.85rem;
		color: var(--color-fg);
	}

	.badge.score {
		font-weight: 600;
		border-color: var(--color-accent);
		color: var(--color-accent);
	}

	.owner {
		margin: 0.35rem 0 0;
		font-size: 0.9rem;
		color: var(--color-muted);
	}

	.summary {
		margin: 0.35rem 0 0;
	}

	.analysis {
		margin: 1rem 0 0;
	}

	h3 {
		margin: 1.5rem 0 0.5rem;
		font-size: 1rem;
	}

	.gaps {
		margin: 0;
		padding-left: 1.25rem;
	}

	.gaps li {
		margin-top: 0.35rem;
	}

	.bars {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.bar-row {
		display: grid;
		grid-template-columns: 7rem 1fr 2.5rem;
		align-items: center;
		gap: 0.6rem;
	}

	.bar-label {
		font-size: 0.85rem;
		font-weight: 600;
	}

	.bar-track {
		height: 0.6rem;
		border-radius: 999px;
		background: var(--color-card-bg);
		border: 1px solid var(--color-border);
		overflow: hidden;
	}

	.bar-fill {
		display: block;
		height: 100%;
		background: var(--color-accent);
	}

	.bar-score {
		font-size: 0.85rem;
		text-align: right;
		color: var(--color-muted);
	}

	.bar-note {
		margin: 0.35rem 0 0;
		font-size: 0.9rem;
		color: var(--color-muted);
	}

	.sources {
		list-style: none;
		margin: 0.35rem 0 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.15rem;
	}

	.reading-order {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
		color: var(--color-muted);
		font-style: italic;
	}
</style>
