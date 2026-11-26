<script lang="ts">
	import { base } from '$app/paths';
	import providers from '$lib/data/providers.json';
	import supermarkets from '$lib/data/supermarkets.json';
	import ideal from '$lib/data/ideal.json';
	import provenance from '$lib/data/provenance.json';
	import grow from '$lib/data/grow.json';

	const providerCount = providers.length;
	const supermarketCount = supermarkets.length;
	const criterionCount = ideal.ideal.length;
	const livedExampleCount = ideal.livedExamples.length;
	const rankedCount = providerCount + supermarketCount;
	const provenanceChainCount = provenance.chains.length;
	const cropCount = grow.crops.length;

	const sections = [
		{
			href: `${base}/ideal/`,
			title: 'Ideal',
			description: `${criterionCount} criteria for what score 100 looks like, plus ${livedExampleCount} real places that have substantially lived it.`
		},
		{
			href: `${base}/alternatives/`,
			title: 'Alternatives',
			description: `${providerCount} Vienna providers outside the big chains: farm boxes, markets, food rescue, and more.`
		},
		{
			href: `${base}/supermarkets/`,
			title: 'Supermarkets',
			description: `${supermarketCount} chains analyzed against the same criteria: Billa, Spar, Ströck, Hofer.`
		},
		{
			href: `${base}/tool/`,
			title: 'Tool',
			description: `Adjust the criteria weights yourself and watch all ${rankedCount} ranked entries reorder live.`
		},
		{
			href: `${base}/provenance/`,
			title: 'Provenance',
			description: `${provenanceChainCount} supply chains traced stage by stage, from producer to retail, with sources and gaps named honestly, and scored into the tool.`
		},
		{
			href: `${base}/editions/`,
			title: 'Editions',
			description: 'Four special editions for specific needs: ready-made meals, pregnancy, specific diets, and bulk & cellar storage.'
		},
		{
			href: `${base}/grow/`,
			title: 'Grow',
			description: `${cropCount} crops that spoil fastest and beat any supply chain when grown at home instead.`
		}
	];

	const futureWaves = [
		'Real ordering-API integration, going beyond the current deep-links and export to place an order directly'
	];
</script>

<svelte:head>
	<title>Ideal Groceries</title>
</svelte:head>

<h1>Ideal Groceries</h1>

<p>
	Build a basket of groceries scored against values that matter, climate impact, fairness,
	health, and price, in one interface. Every item in the basket carries its own rating, and
	every rating carries a source. The scoring method and the data are open source, so anyone can
	check the numbers or adjust the weights to fit their own priorities. First use case: Vienna.
</p>

<div class="cards">
	{#each sections as section (section.href)}
		<a class="card" href={section.href}>
			<h2>{section.title}</h2>
			<p>{section.description}</p>
		</a>
	{/each}
</div>

<section class="future">
	<h2>Future waves</h2>
	<ul>
		{#each futureWaves as item (item)}
			<li>{item}</li>
		{/each}
	</ul>
</section>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.card {
		display: block;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 1rem;
		background: var(--color-card-bg);
		text-decoration: none;
		color: inherit;
	}

	.card h2 {
		margin-top: 0;
		color: var(--color-accent);
	}

	.card p {
		margin-bottom: 0;
		color: var(--color-muted);
	}

	.future {
		margin-top: 2rem;
	}

	.future ul {
		padding-left: 1.25rem;
	}

	.future li {
		margin-bottom: 0.4rem;
		color: var(--color-muted);
	}
</style>
