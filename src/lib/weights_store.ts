import { CRITERIA, defaultWeights, type Weights } from './criteria';

const STORAGE_KEY = 'ideal-groceries:weights';

function clamp(value: number): number {
	if (typeof value !== 'number' || Number.isNaN(value)) return 0;
	return Math.max(0, Math.min(100, value));
}

/**
 * Loads weights from localStorage, falling back to defaults when nothing is
 * stored, storage is unavailable, or the stored value is malformed. Any
 * numeric value found for a known criterion is clamped to 0-100; unknown or
 * missing criteria fall back to their default weight.
 */
export function loadWeights(): Weights {
	const fallback = defaultWeights();
	try {
		const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
		if (!raw) return fallback;

		const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
		const weights: Weights = { ...fallback };
		for (const criterion of CRITERIA) {
			const value = parsed[criterion.id];
			if (typeof value === 'number' && !Number.isNaN(value)) {
				weights[criterion.id] = clamp(value);
			}
		}
		return weights;
	} catch {
		return fallback;
	}
}

/** Saves weights to localStorage, clamped to 0-100. Never throws. */
export function saveWeights(w: Weights): void {
	try {
		const clamped: Weights = { ...w };
		for (const criterion of CRITERIA) {
			clamped[criterion.id] = clamp(w[criterion.id]);
		}
		globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(clamped));
	} catch {
		// no-throw: storage may be unavailable (private browsing, quota, SSR)
	}
}

/** Clears stored weights and returns the defaults. Never throws. */
export function resetWeights(): Weights {
	try {
		globalThis.localStorage?.removeItem(STORAGE_KEY);
	} catch {
		// no-throw
	}
	return defaultWeights();
}
