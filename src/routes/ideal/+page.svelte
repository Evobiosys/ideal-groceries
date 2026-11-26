<script lang="ts">
	import { CRITERIA, type CriterionId } from '$lib/criteria';
	import ideal from '$lib/data/ideal.json';

	function idealFor(id: CriterionId) {
		return ideal.ideal.find((entry) => entry.criterionId === id);
	}

	function labelFor(id: string) {
		return CRITERIA.find((c) => c.id === id)?.label ?? id;
	}
</script>

<svelte:head>
	<title>Ideal: Ideal Groceries</title>
</svelte:head>

<h1>Ideal</h1>

<p>
	What score 100 looks like for groceries, one sentence per criterion, in the order the tool
	weighs them by default. Below that, three real places that have substantially lived this out,
	each with its own gaps.
</p>

<ol class="criteria">
	{#each CRITERIA as criterion (criterion.id)}
		{@const entry = idealFor(criterion.id)}
		<li>
			<h2>{criterion.label}</h2>
			{#if entry}
				<p class="meaning">{entry.meaning}</p>
				<p class="example">For example: {entry.example}</p>
			{/if}
		</li>
	{/each}
</ol>

<h2>Lived examples</h2>

<div class="cards">
	{#each ideal.livedExamples as example (example.name)}
		<article class="card">
			<h3><a href={example.url}>{example.name}</a></h3>
			<p class="location">{example.location}</p>
			<p>{example.summary}</p>
			<div class="chips">
				{#each example.embodies as criterionId (criterionId)}
					<span class="chip">{labelFor(criterionId)}</span>
				{/each}
			</div>
			<p class="gaps"><strong>Where it still falls short:</strong> {example.gaps}</p>
			<ul class="sources">
				{#each example.sources as source (source.url)}
					<li>
						<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
					</li>
				{/each}
			</ul>
		</article>
	{/each}
</div>

<style>
	.criteria {
		list-style: decimal;
		padding-left: 1.5rem;
		margin-top: 1.5rem;
		display: grid;
		gap: 1.25rem;
	}

	.criteria li {
		padding-left: 0.25rem;
	}

	.criteria h2 {
		font-size: 1.05rem;
		margin: 0 0 0.25rem;
	}

	.meaning {
		margin: 0 0 0.25rem;
	}

	.example {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.95rem;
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
	}

	.card h3 {
		margin: 0 0 0.15rem;
	}

	.location {
		margin: 0 0 0.5rem;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0.75rem 0;
	}

	.chip {
		border: 1px solid var(--color-border);
		border-radius: 999px;
		padding: 0.15rem 0.6rem;
		font-size: 0.8rem;
		color: var(--color-fg);
	}

	.gaps {
		font-size: 0.95rem;
	}

	.sources {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.2rem;
	}
</style>
