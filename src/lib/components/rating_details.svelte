<script lang="ts">
	import { CRITERIA, type CriterionId } from '$lib/criteria';
	import type { Rating } from '$lib/scoring';
	import { formatConfidence, formatSource } from '$lib/rating_format';

	let { ratings }: { ratings: Rating[] } = $props();

	function labelFor(id: CriterionId) {
		return CRITERIA.find((c) => c.id === id)?.label ?? id;
	}

	// Present rows in the same fixed CRITERIA order used elsewhere on the site (e.g. the
	// supermarkets bar list), rather than whatever order the source JSON happens to use.
	let orderedRatings = $derived(
		[...ratings].sort(
			(a, b) =>
				CRITERIA.findIndex((c) => c.id === a.criterionId) -
				CRITERIA.findIndex((c) => c.id === b.criterionId)
		)
	);
</script>

<details class="rating-details">
	<summary>Show rating details</summary>
	<ul class="rows">
		{#each orderedRatings as rating (rating.criterionId)}
			<li class="row">
				<div class="row-head">
					<span class="criterion">{labelFor(rating.criterionId)}</span>
					<span class="score">{rating.score}</span>
					<span class="confidence">{formatConfidence(rating.confidence)}</span>
				</div>
				{#if rating.note}
					<p class="note">{rating.note}</p>
				{/if}
				<ul class="sources">
					{#each rating.sources as source (source.url)}
						<li><a href={source.url}>{formatSource(source)}</a></li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
</details>

<style>
	.rating-details {
		margin-top: 0.75rem;
	}

	.rating-details summary {
		cursor: pointer;
		font-size: 0.85rem;
		color: var(--color-accent);
	}

	.rows {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}

	.row {
		border-top: 1px solid var(--color-border);
		padding-top: 0.5rem;
	}

	.row-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.85rem;
	}

	.criterion {
		font-weight: 600;
	}

	.score {
		color: var(--color-accent);
	}

	.confidence {
		color: var(--color-muted);
	}

	.note {
		margin: 0.3rem 0 0;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.sources {
		list-style: none;
		margin: 0.3rem 0 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.15rem;
	}
</style>
