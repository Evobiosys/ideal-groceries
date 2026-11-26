<script lang="ts">
	import '../app.css';
	import { base } from '$app/paths';

	let { children } = $props();

	const nav = [
		{ href: `${base}/`, label: 'Home' },
		{ href: `${base}/ideal/`, label: 'Ideal' },
		{ href: `${base}/alternatives/`, label: 'Alternatives' },
		{ href: `${base}/supermarkets/`, label: 'Supermarkets' },
		{ href: `${base}/tool/`, label: 'Tool' },
		{ href: `${base}/provenance/`, label: 'Provenance' },
		{ href: `${base}/editions/`, label: 'Editions' },
		{ href: `${base}/grow/`, label: 'Grow' }
	];
</script>

<header>
	<a class="masthead" href={`${base}/`}>Ideal Groceries</a>
	<nav>
		{#each nav as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
	</nav>
</header>

<main>
	{@render children()}
</main>

<footer>
	<p>An open EvoBioSys exploration. First use case: Vienna.</p>
</footer>

<style>
	.masthead {
		display: block;
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.3;
		color: var(--color-fg);
		text-decoration: none;
	}

	nav {
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
		margin-top: 0.5rem;
	}

	footer {
		color: var(--color-muted);
		font-size: 0.9rem;
	}
</style>
