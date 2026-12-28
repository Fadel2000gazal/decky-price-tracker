# Price Check

> ## ⚠️ This whole plugin is vibe coded
> I would rather it wasn't. But I'm not a programmer, I'm a complete beginner, and I wanted to fix this problem, so I did what I could: I used AI. **An AI (Claude) wrote the plugin's code and this page.** The ideas and decisions are mine.
>
> Expect mistakes, and please read the code before you rely on it.
>
> **If you're a real developer, please make this better.** Fix it, rewrite it, or build your own version from it. I'd be happy to see that.

## Why I made it
The price plugin I used on my Steam Deck didn't show Saudi prices. I wanted Steam's own price history in my currency, so I tried to make it myself.

**Early version.** So far it has only been used on my own Steam Deck. It is not in the Decky store.

A Decky Loader plugin for the Steam Deck. It shows Steam's own price history for your country on store pages: games, DLC, packages and bundles.

## How to install
You need [Decky Loader](https://decky.xyz).
1. On the Deck, open [Releases](https://github.com/Fadel2000gazal/price-check/releases) and download `PriceCheck.zip`. Don't unzip it.
2. In Decky's settings, turn on **Developer mode**.
3. Open the **Developer** tab, choose **Install Plugin from ZIP File** and pick the file.

## What the box shows
- Today's price, when the sale ends, the lowest saved price, the sale before this one and the next big Steam sale.
- A graph. Select a point with the controller or your finger to see the sale, price and dates.
- A list of past sales, other versions of the game, and a button for the full history on SteamDB.

## Where prices come from
- Price now: Steam.
- Past prices of games: [Open-SteamDB](https://github.com/LOVAHE/Open-SteamDB), a free public archive for non-commercial use. It started in late 2026, so the history is still short. It is not made by SteamDB.
- DLC, packages and other games: the price is saved each time you open the page. Turn on "Check opened pages daily" to save it once a day.

Nothing is taken from SteamDB. Their rules do not allow it.

## Other websites
Choose them in the plugin settings.
- **Buttons:** SteamDB (on), IsThereAnyDeal, GG.deals, PCGamingWiki.
- **ProtonDB rating:** under Steam's "Steam Deck Compatibility" panel, in the normal store (Desktop Mode). Gaming Mode can be turned on in the settings. If a page has no such panel, it goes in the price box.
- **Prices, all off at first:** CheapShark (no key, US dollars), GG.deals (free key from gg.deals/settings), IsThereAnyDeal (key).

These show the cheapest price in other stores. They never change the Steam graph. Keys stay on your Deck and are sent only to the website they belong to.

## Good to know
- "by 25/12/2026" means the price was already there when saving started.
- "All-time low" appears only when prices were saved since the release day.
- Big sale names come from Valve's sale calendar. Names like "Weekend deal" or "Special deal" are worked out from the days a sale started and ended.

## Open source: use it, change it, help
All of it is open source under the [MIT License](LICENSE). You don't need to ask me first. You can use it, copy it, change it and share it, but the past prices it shows come from Open-SteamDB, which allows non-commercial use only.

Ways to help, big or small:
- **Found a mistake or have an idea?** Open an issue. Simple words are fine, I'm learning too.
- **Can code?** Send a pull request. Rewriting the AI's code properly is very welcome, even all of it.
- **Want to take it further?** Fork it and make your own version.
- **Have a Steam Deck?** Try it and tell me what breaks.

## Who made this
- **Code: 100% Claude**, an AI made by Anthropic (except brotli.js, see below). Claude also wrote this page.
- **Fadel:** the idea, the decisions and trying it on a real Steam Deck.

GitHub shows Fadel's name on the files because they were uploaded from his account.

## Changing the code
The parts are in `src`. Run `sh src/build.sh` to join them into `dist/index.js`.
The code is vibe coded (written by AI) and under the MIT License. The one part that isn't is brotli.js 2.2.0 by Devon Govett (also MIT License), which is included.
