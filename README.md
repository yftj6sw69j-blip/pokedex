# Pokédex

A private family Pokédex for real Pokémon trading cards. Open it in a browser, add it to the home screen, and fill it in card by card.

- Every Pokémon from Generation 1 to 9 (1,025), browsable by generation, type, caught, missing and wish list.
- Add a card by typing the number from its bottom corner (like `025/198`) or the Pokémon's name, then tap the exact card.
- The real card picture is shown in the Pokédex, with levels, XP, rarity reveals, trophies and albums.
- **Nine Pocket** (home screen, Today): a daily number puzzle. Place nine of your cards on a binder page and score rows and columns.
- **Trainer → Design my own card**: make cards from a photo, a drawing on paper or a drawing made in the app. They are kept only on the device, apart from the real collection.
- **Trainer → Friends and shop → Friends' card book**: two phones side by side swap player cards by scanning a code on the screen. No server, chat or accounts; `friends.js` lists exactly what a code holds.
- **Trainer → Friends and shop → Connect** (`livelink.js`, `duo.js`, `together.js`): two friends link their apps with an invitation (works once, 30 days, and the sender must say yes). Then: swaps with a £ check, team collection, face-off, finish a set, card battle, guess the card, a weekly challenge and dream pack gifts. Off until a grown-up answers a sum. `lvData()` in `livelink.js` lists exactly what is kept online. Database setup: `links/live.sql`, run it before the app that uses it goes live.
- **Swap finder, Team collection and Pocket swap list** (`together.js`, `pocket.js`): side by side with a code, no internet needed; the pocket list is an A4 page to fold.
- **Opening screen**: `splash.js`. The full one plays at most once every 30 minutes; a tap skips it.
- **Trainer → Play and make → Number Clash**: a game for two people sharing one phone, dealt from the real collection (`clash.js` has the rules).
- **Finish line** (Trainer → My collection, or any set's album): how close a set is, the chance the next pack has a card he needs, and when single cards beat packs. The maths and its sources are at the top of `finish.js`.
- **Card comes alive** (`ar/`, a preview, not linked from the app): point the camera at a real card and it rises out of the table on a 3D stand. It reads the saved collection and never writes to it. Camera tracking is [8th Wall's engine](https://github.com/8thwall/engine), © Niantic Spatial, loaded from its own package.
- The collection is saved on the device only. Use **Albums → Save a backup file** now and then.
- **Friend links** (`links/`, needs a private key): one link per friend, each opening its own empty Pokédex at `friend/`. Database setup: `links/setup.sql`.

Data: Pokémon details and artwork from [PokéAPI](https://pokeapi.co); card pictures and data from the [Pokémon TCG API](https://pokemontcg.io).
Pokémon and all related names are trademarks of Nintendo, Creatures and GAME FREAK. This is a personal, non-commercial family project.
