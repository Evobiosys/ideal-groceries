import type { Source } from './scoring';

export function formatConfidence(c: number): string {
	const band = c < 0.55 ? 'low' : c < 0.75 ? 'medium' : 'high';
	return `confidence ${c} (${band})`;
}

export function formatSource(s: Source): string {
	const accessedNote = s.accessed ? ' (accessed)' : '';
	return `${s.publisher}, ${s.year}${accessedNote} [${s.tier}]`;
}
