# FootMon v0.1.3

A standalone offline Android football bobblehead collector adapted from BaseMon. Open app/src/main/assets/index.html in a browser for the web version (browser storage); Android has separate atomic saves and export/import.

- 60 approved Mythical identities, 261 total curated player identities, 321 forms. All season cards for the same identity share rarity. Ratings are provisional role-based game estimates, not measured data; this is not yet a comprehensive season database.
- Fixed 4–3–3 XI, distinct player identities, cap 550 to 1800, automatic reserves and five substitutions; simulated 90-minute matches, competitive extra time and penalties, gym defense draws.
- Six rarity tiers, single and bulk packs (1/10/100/1000), duplicates, automatic merges, Shiny fusion and Brilliant Mythicals (6 shiny Mythicals + 24 normal duplicates); training to 1000, selling, filters and dark/light/green themes.
- 20 gyms, 14 League opponents, auto-challenges, personal gym to level 100, ordinary and Shiny factories, 24-hour offline catch-up, 10-second auto-wagers.
- Natural shiny chance: 1/300. Daily guaranteed Shiny Factory rarity odds: Common 30%, Uncommon 20%, Rare 15%, Hall Rare 13%, Legendary 12%, Mythical 10%. Build cost 1 million BP.
- Generic stylized bobbleheads; no official affiliation or likeness artwork. No real-money purchases or ads.

Build/test via GitHub Actions, or use Node 22 and Gradle 8.10.2 with Java 17 and Android SDK 35. Browser saves are separate from BaseMon. Additional formations and a larger verified historical catalog are future work. Lower rarity assignments and match tuning are provisional.

## v0.1.1
Peter Crouch's unique trait, **Tall, Wiry, And Yet Silky Smooth**, gives both season forms at least 82 ball control and a 25% aerial-shot chance with +8 effective finishing; the Robot celebration remains. Shiny Factory rarity odds are rebalanced above; ordinary shiny odds and existing save schema remain unchanged. New factory outputs use the revised odds without resetting timers.

## v0.1.2
Maximum roster allowance is 1800 from the start of career progression, with no 100-title gate or intermediate 1500 ceiling. Actual starting allowance remains 550 and increases with wins and badges as before. Existing saves benefit automatically.

## v0.1.3
Natural shiny odds are 1 in 300. Auto wagers now persist their rarity, next 10-second deadline, and session statistics in the save. Offline catch-up uses the existing 24-hour limit (up to 8640 wagers if enough eligible duplicates remain), chronological scheduler and bounded checkpoints. Wagers stop on exhaustion, manual stop, or an invalid lineup; automatic rewards stay silent. Legacy saves start with no auto wagers running. Imported backups pause auto wagers along with other battles. Shiny Factory rarity odds unchanged.
