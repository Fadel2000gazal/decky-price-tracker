# Decky Price Tracker

> ## ⚠️ This whole plugin is vibe coded
> I would rather it wasn't. But I'm not a programmer, I'm a complete beginner, and I wanted to fix this problem, so I did what I could: I used AI. **An AI (Claude) wrote the plugin's code and this page.** The ideas and decisions are mine.
>
> Expect mistakes, and please read the code before you rely on it.
>
> **If you're a real developer, please make this better.** Fix it, rewrite it, or build your own version from it. I'd be happy to see that.

## Why I made it
The price plugin I used on my Steam Deck didn't show prices for my store region. I wanted Steam's own price history in my currency, so I tried to make it myself.

**Early version.** So far it has only been used on my own Steam Deck. It is not in the Decky store.

A Decky Loader plugin for the Steam Deck. It shows Steam's own price history for your country on store pages: games, DLC, packages and bundles.

## How to install
You need [Decky Loader](https://decky.xyz). In Decky's settings, turn on **Developer mode** first.

**Easy way:** open the **Developer** tab, paste this into **Install Plugin from URL** and confirm:

```text
https://github.com/Fadel2000gazal/decky-price-tracker/releases/latest/download/DeckyPriceTracker.zip
```

**With [Decky Direct Updater](https://github.com/nukeador/deckyup):** press its search icon, type `Fadel2000gazal/decky-price-tracker` and choose **Install**.

## How to update
Decky Direct Updater finds new versions by itself and shows an **Update** button. Without it, install from the same address again. Your settings stay.

**Coming from Price Check (0.4.2 or older)?** This is the same plugin with a new name. Uninstall Price Check in Decky first, then install this one.

## What the box shows
I love how SteamDB's price tracker looks, so I wanted this to look like it. It is not made by SteamDB and has no connection to them.

- Today's price, when the sale ends, the lowest saved price, the sale before this one and the next big Steam sale.
- A graph you can zoom: pinch or use the buttons under it, and drag to move. Press or select a point with the controller or your finger to see the sale, price and dates.
- A list of past sales with their names (like Winter Sale), dates and prices, other versions of the game, and buttons for the full history on SteamDB and the game's page on Open-SteamDB.
- If Open-SteamDB doesn't follow a game yet, a button opens its request form with the game filled in. Type your email the first time. The plugin remembers it on your Deck and fills it in next time, so you only press **Send**. You can clear it in the plugin settings. Please ask only for games you really want.

## Where prices come from
- Price now: Steam.
- Past prices of games, DLC and bundles: the API of [Open-SteamDB](https://github.com/LOVAHE/Open-SteamDB), a free public archive for non-commercial use. It started in late 2026 and gives the last few price changes, so the history is still short. The plugin keeps them on your Deck, so the history grows. Open-SteamDB is not made by Valve, Steam or SteamDB.
- Packages, and anything Open-SteamDB does not follow: the price is saved each time you open the page. Turn on "Check opened pages daily" to save it once a day.

Nothing is taken from SteamDB. Their rules do not allow it.

## Other websites
Choose them in the plugin settings.
- **Buttons:** SteamDB (on), Open-SteamDB (on), IsThereAnyDeal, GG.deals, PCGamingWiki, or your own website. You choose which one is the main button.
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

## Did the AI use your code?
AI learns from other people's code, and I can't always tell where something came from. If the AI used your code here and you don't like it, **just message me (open an issue) and I will take the project down or archive it.**

I vibe code a lot, but I'm trying to learn. I only post things that fix an inconvenience I had myself.

## Who made this
- **Code: 100% Claude**, an AI made by Anthropic. Claude also wrote this page.
- **Me:** the idea, the decisions and trying it on a real Steam Deck.

GitHub shows my account on the files because they were uploaded from it.

## Changing the code
The parts are in `src`. Run `sh src/build.sh` to join them into `dist/index.js`.
The code is vibe coded (written by AI) and under the MIT License.
