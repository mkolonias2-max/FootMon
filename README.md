# FootMon v0.1.0

A standalone offline Android football bobblehead collector adapted from BaseMon. Open app/src/main/assets/index.html in a browser for the web version (browser storage); Android has separate atomic saves and export/import.

- 60 approved Mythical identities, 261 total curated player identities, 321 forms. All season cards for the same identity share rarity. Ratings are provisional role-based game estimates, not measured data; this is not yet a comprehensive season database.
- Fixed 4–3–3 XI, distinct player identities, cap 550 to 1800, automatic reserves and five substitutions; simulated 90-minute matches, competitive extra time and penalties, gym defense draws.
- Six rarity tiers, single and bulk packs (1/10/100/1000), duplicates, automatic merges, Shiny fusion and Brilliant Mythicals (6 shiny Mythicals + 24 normal duplicates); training to 1000, selling, filters and dark/light/green themes.
- 20 gyms, 14 League opponents, auto-challenges, personal gym to level 100, ordinary and Shiny factories, 24-hour offline catch-up, 10-second auto-wagers.
- Natural shiny chance: 1/600. Daily guaranteed Shiny Factory rarity odds: Common 65%, Uncommon 23%, Rare 8%, Hall Rare 3%, Legendary 0.8%, Mythical 0.2%. Build cost 1 million BP.
- Generic stylized bobbleheads; no official affiliation or likeness artwork. No real-money purchases or ads.

Build/test via GitHub Actions, or use Node 22 and Gradle 8.10.2 with Java 17 and Android SDK 35. Browser saves are separate from BaseMon. Additional formations and a larger verified historical catalog are future work. Lower rarity assignments and match tuning are provisional.
