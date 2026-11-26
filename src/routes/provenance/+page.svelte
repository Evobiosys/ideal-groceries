<script lang="ts">
	import provenanceData from '$lib/data/provenance.json';
	import productsData from '$lib/data/products.json';
	import providersData from '$lib/data/providers.json';
	import supermarketsData from '$lib/data/supermarkets.json';
	import { traceabilityShare, type Chain } from '$lib/product_score';
	import { CRITERIA, type CriterionId } from '$lib/criteria';

	const chains = provenanceData.chains as Chain[];
	const euLegislation = provenanceData.euLegislation;

	const STAGE_LABELS: Record<string, string> = {
		producer: 'Producer',
		processing: 'Processing',
		transport: 'Transport',
		retail: 'Retail'
	};

	const productNameById = new Map(
		(productsData as { id: string; name: string }[]).map((p) => [p.id, p.name])
	);
	const actorNameById = new Map(
		[
			...(providersData as { id: string; name: string }[]),
			...(supermarketsData as { id: string; name: string }[])
		].map((a) => [a.id, a.name])
	);

	function productName(productId: string): string {
		return productNameById.get(productId) ?? productId;
	}

	function providerName(providerId: string): string {
		return actorNameById.get(providerId) ?? providerId;
	}

	function knownCount(chain: Chain): number {
		return chain.stages.filter((s) => s.known).length;
	}

	function traceabilitySentence(chain: Chain): string {
		const known = knownCount(chain);
		const total = chain.stages.length;
		const pct = Math.round(traceabilityShare(chain) * 100);
		return `${known} of ${total} stages established, traceability ${pct}`;
	}

	function criterionLabel(id: CriterionId): string {
		return CRITERIA.find((c) => c.id === id)?.label ?? id;
	}
</script>

<svelte:head>
	<title>Provenance: Ideal Groceries</title>
</svelte:head>

<h1>Provenance</h1>

<p>
	Every product on a shelf traveled a chain from the shop back to the producer. Most of that
	chain stays invisible: shoppers see a brand and a price, not who grew the food, who processed
	it, or how it moved. The chains below trace what could actually be established from public
	sources for the tool's products across several sourcing models, from conventional supermarket
	private labels to buying straight from a farm. Where a stage could not be established, it says
	so, rather than guessing. These same chains now feed the tool's scoring directly: known stages
	replace a shop's general rating for that product, and unknown stages pull the affected
	criteria toward neutral rather than assuming the best.
</p>

<div class="chains">
	{#each chains as chain (chain.id)}
		<section class="chain">
			<h2>{chain.product}</h2>
			<p class="chain-meta">
				Traces <strong>{productName(chain.productId)}</strong> at
				<strong>{providerName(chain.providerId)}</strong>. {traceabilitySentence(chain)}.
			</p>
			<div class="flow">
				{#each chain.stages as stage, i (`${chain.id}-${i}`)}
					<div class="stage-wrap">
						<article class="stage" class:unknown={!stage.known}>
							<h3>{STAGE_LABELS[stage.stage] ?? stage.stage}</h3>
							{#if stage.known}
								<p class="actor">{stage.actor}</p>
								{#if stage.location}
									<p class="location">{stage.location}</p>
								{/if}
								{#if stage.valuesNotes}
									<p class="notes">{stage.valuesNotes}</p>
								{/if}
								{#if stage.sources}
									<ul class="sources">
										{#each stage.sources as source (source.url)}
											<li>
												<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
											</li>
										{/each}
									</ul>
								{/if}
								{#if stage.stageRatings && stage.stageRatings.length > 0}
									<ul class="stage-ratings">
										{#each stage.stageRatings as sr (sr.criterionId)}
											<li class="stage-rating">
												<div class="sr-head">
													<span class="sr-criterion">{criterionLabel(sr.criterionId)}</span>
													<span class="sr-score">{sr.score}</span>
												</div>
												<p class="sr-note">{sr.note}</p>
											</li>
										{/each}
									</ul>
								{/if}
							{:else}
								<p class="gap-label">Not established</p>
								<p class="gap">{stage.gap}</p>
							{/if}
						</article>
						{#if i < chain.stages.length - 1}
							<span class="arrow" aria-hidden="true">&#8594;</span>
						{/if}
					</div>
				{/each}
			</div>
		</section>
	{/each}
</div>

<section class="eu">
	<h2>EU supply-chain transparency law</h2>
	<p>{euLegislation.summary}</p>
	<ul class="sources">
		{#each euLegislation.sources as source (source.url)}
			<li>
				<a href={source.url}>{source.publisher}</a>, {source.year} [{source.tier}]
			</li>
		{/each}
	</ul>
</section>

<p class="closing">
	This page shows what could be verified, chain by chain. The Tool page uses these same chains
	directly: a known stage's rating replaces a shop's general rating for that criterion, and an
	unknown stage pulls a product's affected criteria toward neutral, the same way an unrated
	criterion already does elsewhere on the site.
</p>

<style>
	.chains {
		display: grid;
		gap: 2rem;
		margin-top: 1.5rem;
	}

	.chain h2 {
		margin-bottom: 0.35rem;
	}

	.chain-meta {
		margin: 0 0 0.9rem;
		font-size: 0.9rem;
		color: var(--color-muted);
	}

	.flow {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
		gap: 0.5rem;
	}

	.stage-wrap {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.stage {
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		padding: 0.75rem 0.9rem;
		background: var(--color-card-bg);
		width: 15rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.stage.unknown {
		border-style: dashed;
		background: transparent;
	}

	.stage h3 {
		margin: 0;
		font-size: 0.95rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		color: var(--color-muted);
	}

	.actor {
		margin: 0;
		font-weight: 600;
	}

	.location {
		margin: 0;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.notes {
		margin: 0.2rem 0 0;
		font-size: 0.85rem;
	}

	.gap-label {
		margin: 0;
		font-weight: 600;
		color: var(--color-muted);
	}

	.gap {
		margin: 0;
		font-size: 0.85rem;
		font-style: italic;
		color: var(--color-muted);
	}

	.sources {
		list-style: none;
		margin: 0.4rem 0 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--color-muted);
	}

	.sources li {
		margin-top: 0.15rem;
	}

	.stage-ratings {
		list-style: none;
		margin: 0.4rem 0 0;
		padding: 0.4rem 0 0;
		border-top: 1px solid var(--color-border);
		display: grid;
		gap: 0.4rem;
	}

	.sr-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.8rem;
	}

	.sr-criterion {
		font-weight: 600;
	}

	.sr-score {
		color: var(--color-accent);
	}

	.sr-note {
		margin: 0.15rem 0 0;
		font-size: 0.78rem;
		color: var(--color-muted);
	}

	.arrow {
		font-size: 1.3rem;
		color: var(--color-muted);
		flex-shrink: 0;
	}

	.eu {
		margin-top: 2.5rem;
		max-width: 60rem;
	}

	.closing {
		margin-top: 2rem;
		color: var(--color-muted);
		font-size: 0.95rem;
		max-width: 60rem;
	}

	@media (max-width: 40rem) {
		.flow {
			flex-direction: column;
			align-items: stretch;
		}

		.stage-wrap {
			flex-direction: column;
			align-items: stretch;
		}

		.stage {
			width: auto;
		}

		.arrow {
			transform: rotate(90deg);
			align-self: center;
		}
	}
</style>
