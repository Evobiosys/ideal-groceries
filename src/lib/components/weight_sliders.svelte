<script lang="ts">
	import { CRITERIA, type CriterionId } from '$lib/criteria';
	import type { Weights } from '$lib/criteria';

	let {
		weights = $bindable(),
		onReset
	}: { weights: Weights; onReset?: () => void } = $props();

	function handleInput(id: CriterionId, event: Event) {
		const raw = Number((event.currentTarget as HTMLInputElement).value);
		const value = Number.isNaN(raw) ? 0 : Math.max(0, Math.min(100, raw));
		weights = { ...weights, [id]: value };
	}
</script>

<div class="sliders">
	{#each CRITERIA as criterion (criterion.id)}
		<div class="row">
			<div class="row-head">
				<label for={`weight-${criterion.id}`}>{criterion.label}</label>
				<span class="value">{weights[criterion.id]}</span>
			</div>
			<input
				id={`weight-${criterion.id}`}
				type="range"
				min="0"
				max="100"
				value={weights[criterion.id]}
				oninput={(event) => handleInput(criterion.id, event)}
			/>
			<p class="description">{criterion.description}</p>
		</div>
	{/each}
	<button type="button" class="reset" onclick={() => onReset?.()}>Reset to defaults</button>
</div>

<style>
	.sliders {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.row {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}

	.row-head label {
		font-weight: 600;
	}

	.value {
		font-variant-numeric: tabular-nums;
		color: var(--color-muted);
	}

	input[type='range'] {
		width: 100%;
		max-width: 100%;
	}

	input[type='range']:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.description {
		margin: 0;
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.reset {
		align-self: flex-start;
		margin-top: 0.5rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.4rem;
		background: var(--color-bg);
		color: var(--color-fg);
		font: inherit;
		cursor: pointer;
	}

	.reset:hover {
		border-color: var(--color-accent);
	}

	.reset:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}
</style>
