import { describe, it, expect, beforeEach } from 'vitest';
import { loadWeights, saveWeights, resetWeights } from '../src/lib/weights_store';
import { defaultWeights } from '../src/lib/criteria';

// jsdom is not installed in this project; stub a minimal in-memory localStorage
// on globalThis so weights_store's try/catch localStorage access has something
// to read and write during tests.
class MemoryStorage {
	private store = new Map<string, string>();

	getItem(key: string): string | null {
		return this.store.has(key) ? this.store.get(key)! : null;
	}

	setItem(key: string, value: string): void {
		this.store.set(key, String(value));
	}

	removeItem(key: string): void {
		this.store.delete(key);
	}

	clear(): void {
		this.store.clear();
	}

	get length(): number {
		return this.store.size;
	}

	key(index: number): string | null {
		return Array.from(this.store.keys())[index] ?? null;
	}
}

(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();

beforeEach(() => { globalThis.localStorage?.clear?.(); });

describe('weights store', () => {
  it('returns defaults when nothing stored or storage unavailable', () => {
    expect(loadWeights()).toEqual(defaultWeights());
  });
  it('round-trips saved weights and clamps to 0-100', () => {
    const w = { ...defaultWeights(), price: 150, ownership: -5 };
    saveWeights(w);
    const loaded = loadWeights();
    expect(loaded.price).toBe(100);
    expect(loaded.ownership).toBe(0);
  });
  it('reset returns defaults', () => {
    saveWeights({ ...defaultWeights(), price: 99 });
    expect(resetWeights()).toEqual(defaultWeights());
  });
});
