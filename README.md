# Ideal Groceries

> Status: beta / early access. Licensed under AGPL-3.0-or-later. Want a dual licence under AMPL? Reach out.

An open EvoBioSys exploration: groceries scored against values (climate, fairness, health,
price) in one interface. First use case: Vienna.

## Spec

Spec: `docs/superpowers/specs/2026-08-22-ideal-groceries-spec.md`.

## Stack

SvelteKit, static prerendered site (`@sveltejs/adapter-static`), Vitest for tests.

## Routes

- `/`: vision statement, section teasers (counts derived from the data at build time), and
  future waves
- `/ideal`: 14 criteria for what score 100 looks like, plus 3 lived examples
- `/alternatives`: 11 Vienna providers outside the big chains, scored on the same criteria
- `/supermarkets`: Billa, Spar, Ströck, Hofer analyzed against the same criteria
- `/tool`: interactive weight adjustment, ranking all 15 providers and chains live; basket
  builder scores basket items from their traced chains (if any) for transparency, and offers break-even analysis and export
- `/provenance`: 20 traced supply chains (e.g. zurueck-zum-ursprung bread, Ja! Natürlich milk) with documented stages and data sources; each traced chain feeds per-product scoring through the traceability criterion and stage-derived ratings for other criteria
- `/editions`: four special editions (Vienna, rural, organic, budget)
- `/grow`: self-cultivation crops and growing guides

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Produces a static site in `build/` with relative asset paths, so it works when served under a
path prefix.

## Test

```bash
npm test
npm run build
npx tsc --noEmit
```

## Deploy

```bash
./deploy.sh
```

Builds and rsyncs `build/` to a static host you configure in `deploy.env` (copy
`deploy.example.env`).

## Project layout

- `src/lib/`: shared modules (criteria model, scoring engine, weights store)
- `src/lib/data/`: JSON data (providers, supermarkets, ideal criteria and lived examples)
- `tests/`: Vitest tests

## License

AGPL-3.0-or-later. See `LICENSE`. Want a dual licence under AMPL? Reach out (connect@japossert.com).
