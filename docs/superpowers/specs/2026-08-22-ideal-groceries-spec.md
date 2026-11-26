# Ideal Groceries — Spec (exported from Tana, 2026-08-22)

Source of truth: Tana node `joRnJYPGuJtI` ("We need to get groceries regularly #prompt"),
parent project `PGD3Kek2sMtZ` ("ideal groceries #project_holon"), plus referenced nodes.
Jakob confirmed 2026-08-22: this Tana tree IS the plan input; upfront answers below override where they refine it.

## Vision

A regular grocery routine for a young family (baby arriving mid-Feb) with clearly planned
meals at home, ordered through ONE interface ("like an Amazon for food shopping") that
scores every product and the whole basket against EvoBioSys Values — an open-source
supply-chain-aware grocery tool. Hello Fresh style interface/visuals/recipe steps
(including print visuals), but sourced according to values ("recreate HelloFresh from
common-sourced farmers").

## EvoBioSys Values (rough priority order — node `zafkonybEai6`)

1. good ownership — in order: Commons-ownership > owned by a collective > indigenous owned > not wealthy owner > family owned > SME
2. good stewardship — according to ESG; non-extraction
3. sourced from places that have abundance
4. good production — for food, in order: permaculture > organic; vegan
5. treating their employees well — specifically supportive of them having an education
6. regenerative — even more than sustainable
7. reuse — even more than recycle
8. regional — perspectives: transportation (in Vienna), jurisdiction (able to sue and be heard in court), tax (supporting local economy); chronologically Vienna > Austria > neighboring countries, prioritizing shorter transportation
9. seasonal
10. natural ingredients — not artificial, not chemical
11. healthy ingredients — not known unhealthy ingredients

Preferred brands, in order: Alnatura, Zurück zum Ursprung.

## Jakob's upfront answers (2026-08-22)

- Wave-1 scope: (a) ideal map + 3 lived examples, (b) Vienna alternatives visual overview,
  (c) website + tool skeleton, (d) supermarket regenerative analysis with **Billa first,
  Hofer last** ("Hofer I want to see last because it is cheapest and most convenient").
- Diet: **vegan-leaning, not strict** — prefer vegan/vegetarian in scoring but include
  animal products from top-value producers. Add **climate-sensitivity** to scoring:
  vegan scores better because animals consume feed instead of land producing food directly.
- Price: **user-decides-by-slider** — importance of price is a slider, like all other criteria.

## Aims (from Tana)

- Thorough research on grocery providers: farmer boxes, farmers markets, neighborhood
  farms, supermarket delivery (Hofer named), order-and-collect at supermarket.
- Applied framework evaluating providers against values; per-product combined score
  that each user can modify (onboarding session to adjust weights — cf. meta-democracy.org/pi participatory pattern, #opt).
- One interface to order everything, showing the exact combined score of an order,
  including break-even analysis: where buying more value-aligned items from another
  shop makes things LESS sustainable overall, and by how much.
- Open-source tool for grocery supply chains. Full supply-chain provenance
  (shop → transporters/resellers → producer, each with their value-sets).
  Note: blockchain projects exist here (#research); EU passed (then scaled back) legislation.
- Website WITHOUT personal circumstances — only "first use case is Vienna".
  Host: evobiosys.org/food/ideal-groceries; tool later at app.evobiosys.org/food/ideal-groceries.
- Default user: young family of 2 with a baby; groceries (not full meals); can collect
  items at stores. Cellar/bulk storage = special edition (default user has no cellar).
- Special editions: ready-made-food ordering; pregnant women (exclusions, quicker
  on-demand); specific diets.
- Visual overview of alternatives existing in Vienna (constraint: Vienna).
  Named: Too Good To Go; food delivery services ranked by how well they treat drivers
  (specifically: supportive of their education).
- Tasks node: map out "our ideal" (full EvoBioSys Values = score 100) + give 3 examples
  of where the ideal has been lived out.

## Related context (Tana refs)

- "combined with → simple subsystems" (`ZdjkQAciR6C4`): fridge inventory (no smart
  fridge), meal planning, open-source Hello Fresh, provenance chain, curating grocery
  desires (interface/guide + diet), calorie/nutrient counter, health programs
  ("let your food be your medicine"), lifestyle sports. — Future waves, not wave 1.
- Old Hello Fresh note found (`XGzaaCDlK-E8`, Logseq 2023-11-24, 9EPhR_food):
  "low hanging fruits for self-cultivation — those that go bad fast (salads), ideally
  grow year-round, different species, self-planting made easy, like Hello Fresh."
  → self-cultivation angle: mention as future subsystem on the site.
- Kim Sellberg #person works on something similar — Open Food Incubator
  (miro board on file). Potential collaborator; do NOT name him on the site.
- Fundable by: "Tech for People" by Stadt Wien.
- Inspiration: Kaja's video — Sunday-evening online ordering for the week.

## Global constraints (binding for all tasks)

- Site copy: English, no personal circumstances (no pregnancy/cellar/street specifics as
  personal facts; generic features only), "first use case: Vienna". Plain punctuation,
  no em dashes. German brand/organization names stay German.
- Sources cited with publisher + date, tiered [A/B/C] (A legal/gov/science, B journalism/analysis, C community).
- License MIT. Local-only git repo — never push to a public remote.
- Deploy only to the draft path (evobiosys.org/draft-food-ideal-groceries/); the final
  evobiosys.org/food/ideal-groceries promotion is Jakob's word.
- Svelte (SvelteKit + adapter-static), Vitest. Static output, self-contained, no CDNs.
- snake_case filenames for scripts; small focused modules.
