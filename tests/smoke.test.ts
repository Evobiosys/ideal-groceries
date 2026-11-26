import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('scaffold', () => {
	it('layout names all seven sections', () => {
		const layout = readFileSync('src/routes/+layout.svelte', 'utf8');
		for (const path of [
			'ideal',
			'alternatives',
			'supermarkets',
			'tool',
			'provenance',
			'editions',
			'grow'
		]) {
			expect(layout).toContain(path);
		}
	});

	it('editions route names all four editions', () => {
		const page = readFileSync('src/routes/editions/+page.svelte', 'utf8');
		for (const edition of [
			'Ready-made meals',
			'Pregnancy',
			'Specific diets',
			'Bulk & cellar storage'
		]) {
			expect(page).toContain(edition);
		}
	});
});
