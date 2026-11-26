import { describe, it, expect } from 'vitest';
import { CRITERIA, type Weights } from '../src/lib/criteria';
import type { Rating } from '../src/lib/scoring';
import { analyzeBasket, type BasketItem, type ProviderRatings, type Product } from '../src/lib/basket';
import { basketText, mailtoHref, whatsappHref } from '../src/lib/basket_export';

// Weights isolating a single criterion so combinedScore equals the fixture rating exactly.
function ownershipOnlyWeights(): Weights {
	const w = {} as Weights;
	for (const c of CRITERIA) w[c.id] = 0;
	w.ownership = 100;
	return w;
}

function ratingFor(score: number): Rating[] {
	return [
		{
			criterionId: 'ownership',
			score,
			confidence: 0.9,
			note: 'fixture rating',
			sources: [{ publisher: 'Fixture', year: 2026, tier: 'C', url: 'https://example.test/fixture' }]
		}
	];
}

const providerRatings: ProviderRatings[] = [
	{ id: 'shop-a', name: 'Shop A', ratings: ratingFor(90) },
	{ id: 'shop-b', name: 'Shop B', ratings: ratingFor(60) }
];

const milk: Product = {
	id: 'milk-1l',
	name: 'Milk (1 l)',
	category: 'dairy',
	offers: [
		{ providerId: 'shop-a', priceEstimate: 1.8, note: '', orderUrl: 'https://shop-a.test/milk', sources: [] },
		{ providerId: 'shop-b', priceEstimate: 1.5, note: '', orderUrl: 'https://shop-b.test/milk', sources: [] }
	]
};

const bread: Product = {
	id: 'bread-1',
	name: 'Bread',
	category: 'bread',
	// Only an unrated provider offers this item, so it will be assigned to a
	// provider absent from analysis.singles (no ProviderRatings entry for 'unrated-shop').
	offers: [{ providerId: 'unrated-shop', priceEstimate: 2.0, note: '', orderUrl: null, sources: [] }]
};

const products: Product[] = [milk, bread];
const weights = ownershipOnlyWeights();
const basket: BasketItem[] = [
	{ productId: 'milk-1l', quantity: 2 },
	{ productId: 'bread-1', quantity: 1 }
];

describe('basketText: groups by provider, lists products with quantity and price, ends with a total', () => {
	const analysis = analyzeBasket(basket, products, providerRatings, weights);
	const text = basketText(analysis, basket, products);

	it('uses provider names as group headers for rated providers', () => {
		// milk is best-scored on Shop A (90 > 60), so Shop A is a group header.
		expect(text).toContain('Shop A');
	});

	it('falls back to the raw provider id when the assigned provider has no ProviderRatings entry', () => {
		expect(text).toContain('unrated-shop');
	});

	it('lists each product line with its quantity and an EUR price', () => {
		expect(text).toMatch(/Milk \(1 l\).*x2.*EUR 3\.60/);
		expect(text).toMatch(/Bread.*x1.*EUR 2\.00/);
	});

	it('ends with a total line summing every assigned item', () => {
		expect(text).toMatch(/Total: EUR 5\.60/);
	});

	it('never fabricates coverage: exactly one product line per basket item', () => {
		const productLines = text.split('\n').filter((l) => l.startsWith('  ')).length;
		expect(productLines).toBe(basket.length);
	});

	it('total line matches analysis.split.cost (the same cost the analysis panel renders)', () => {
		const match = text.match(/Total: EUR (\d+\.\d{2})/);
		expect(match).not.toBeNull();
		expect(Number(match![1])).toBeCloseTo(analysis.split.cost, 2);
	});
});

describe('basketText and hrefs: non-ASCII provider name (Stroeck) survives grouping and URL-encoding', () => {
	const nonAsciiProviderRatings: ProviderRatings[] = [{ id: 'stroeck', name: 'Ströck', ratings: ratingFor(70) }];
	const bread2: Product = {
		id: 'bread-2',
		name: 'Bread rolls',
		category: 'bread',
		offers: [{ providerId: 'stroeck', priceEstimate: 0.6, note: '', orderUrl: 'https://stroeck.test/', sources: [] }]
	};
	const nonAsciiBasket: BasketItem[] = [{ productId: 'bread-2', quantity: 3 }];
	const analysis = analyzeBasket(nonAsciiBasket, [bread2], nonAsciiProviderRatings, weights);
	const text = basketText(analysis, nonAsciiBasket, [bread2]);

	it('basketText renders the non-ASCII provider name as the group header', () => {
		expect(text).toContain('Ströck');
	});

	it('mailtoHref percent-encodes the non-ASCII character, no raw spaces/newlines', () => {
		const href = mailtoHref(text);
		expect(href.includes(' ')).toBe(false);
		expect(href.includes('\n')).toBe(false);
		expect(href).toContain(encodeURIComponent('ö'));
		expect(href.includes('ö')).toBe(false);
	});

	it('whatsappHref percent-encodes the non-ASCII character, no raw spaces/newlines', () => {
		const href = whatsappHref(text);
		expect(href.includes(' ')).toBe(false);
		expect(href.includes('\n')).toBe(false);
		expect(href).toContain(encodeURIComponent('ö'));
		expect(href.includes('ö')).toBe(false);
	});
});

describe('mailtoHref and whatsappHref: properly URL-encoded, no raw spaces or newlines', () => {
	const sample = 'Shop A:\n  Milk (1 l) x2 - EUR 3.60\n\nTotal: EUR 3.60';

	it('mailtoHref starts with the mailto scheme and a fixed subject', () => {
		const href = mailtoHref(sample);
		expect(href.startsWith('mailto:?subject=Grocery%20order&body=')).toBe(true);
	});

	it('mailtoHref contains no raw spaces or newlines', () => {
		const href = mailtoHref(sample);
		expect(href.includes(' ')).toBe(false);
		expect(href.includes('\n')).toBe(false);
	});

	it('mailtoHref encodes spaces as %20, not +', () => {
		const href = mailtoHref(sample);
		expect(href).toContain('%20');
		expect(href.includes('+')).toBe(false);
	});

	it('whatsappHref points at wa.me with an encoded text param', () => {
		const href = whatsappHref(sample);
		expect(href.startsWith('https://wa.me/?text=')).toBe(true);
	});

	it('whatsappHref contains no raw spaces or newlines and encodes newlines as %0A', () => {
		const href = whatsappHref(sample);
		expect(href.includes(' ')).toBe(false);
		expect(href.includes('\n')).toBe(false);
		expect(href).toContain('%0A');
	});
});
