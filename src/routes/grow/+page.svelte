<script lang="ts">
	import growData from '$lib/data/grow.json';
	import { base } from '$app/paths';

	const crops = growData.crops;
</script>

<svelte:head>
	<title>Grow: Ideal Groceries</title>
</svelte:head>

<h1>Grow</h1>

<p>
	The fastest-spoiling groceries are the best candidates to grow yourself: a bag of salad leaves
	is already wilting on the way home, but a windowsill tray of the same greens is still alive
	when it gets cut. The idea here is not a full vegetable garden, just the small set of crops that
	go bad fastest, are hard to buy genuinely fresh, and can be grown with kit-like ease, closer to
	a meal-kit box than to farming.
</p>

<div class="crops">
	{#each crops as crop (crop.id)}
		<article class="crop">
			<h2>{crop.name}</h2>
			<div class="badges">
				<span class="badge difficulty-{crop.difficulty}">{crop.difficulty}</span>
				{#if crop.yearRound}<span class="badge">Year-round</span>{/if}
				{#if crop.indoorOk}<span class="badge">Indoor OK</span>{/if}
				<span class="badge days">{crop.daysToHarvest} days to harvest</span>
			</div>
			<p class="why">{crop.whyHome}</p>
			<ul class="sources">
				{#each crop.sources as source (source.url)}
					<li>
						<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
					</li>
				{/each}
			</ul>
		</article>
	{/each}
</div>

<section class="tie-in">
	<h2>How this ties in</h2>
	<p>
		Nothing on this page competes with the values scoring elsewhere in the <a href={`${base}/tool/`}
			>tool</a
		>; it sits next to it. Any crop grown at home simply drops out of the basket the tool would
		otherwise build, the same way an item already in the pantry does. A future basket flow could ask
		which of these a household already grows and quietly remove them from what gets bought, rather
		than scoring who to buy them from at all.
	</p>
</section>

<style>
	.crops {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.crop {
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 1rem;
		background: var(--color-card-bg);
	}

	.crop h2 {
		margin: 0 0 0.5rem;
		font-size: 1.05rem;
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
		font-size: 0.78rem;
		color: var(--color-fg);
	}

	.badge.difficulty-easy {
		border-color: var(--color-accent);
		color: var(--color-accent);
	}

	.badge.days {
		color: var(--color-muted);
	}

	.why {
		margin: 0 0 0.6rem;
	}

	.sources {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.15rem;
	}

	.tie-in {
		margin-top: 2.5rem;
		max-width: 42rem;
	}
</style>
