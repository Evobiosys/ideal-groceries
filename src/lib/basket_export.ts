import type { BasketAnalysis, BasketItem, Product } from './basket';

/**
 * Renders the basket as a plain-text order list, grouped by the provider each
 * item is assigned to under the split plan (analysis.split), with per-line
 * quantities and EUR prices and a trailing total line.
 *
 * Provider names are sourced from analysis.singles (the only place basketText's
 * inputs carry a providerId -> name mapping). A provider that wins the split
 * assignment but was excluded from singles (no ProviderRatings entry, i.e.
 * unrated) falls back to its raw providerId rather than fabricating a name.
 */
export function basketText(analysis: BasketAnalysis, basket: BasketItem[], products: Product[]): string {
	const productById = new Map(products.map((p) => [p.id, p]));
	const nameByProviderId = new Map(analysis.singles.map((s) => [s.providerId, s.name]));

	const lines: string[] = [];
	lines.push('Grocery basket order (Ideal Groceries)');
	lines.push('Prices are estimates in EUR.');
	lines.push('');

	let total = 0;

	for (const providerId of analysis.split.providers) {
		const name = nameByProviderId.get(providerId) ?? providerId;
		lines.push(`${name}:`);
		for (const item of basket) {
			if (analysis.split.assignments[item.productId] !== providerId) continue;
			const product = productById.get(item.productId);
			if (!product) continue;
			const offer = product.offers.find((o) => o.providerId === providerId);
			if (!offer) continue;
			const lineTotal = offer.priceEstimate * item.quantity;
			total += lineTotal;
			lines.push(`  ${product.name} x${item.quantity} - EUR ${lineTotal.toFixed(2)}`);
		}
		lines.push('');
	}

	lines.push(`Total: EUR ${total.toFixed(2)}`);

	return lines.join('\n');
}

/** mailto: link with a fixed subject and the order text as the body, fully URL-encoded. */
export function mailtoHref(text: string): string {
	return `mailto:?subject=${encodeURIComponent('Grocery order')}&body=${encodeURIComponent(text)}`;
}

/** wa.me link pre-filling a WhatsApp message with the order text, fully URL-encoded. */
export function whatsappHref(text: string): string {
	return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
