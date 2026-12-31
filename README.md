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

![The price box on a store page, with today's price, the graph and past sales](images/price-box.png)

## How to install
You need [Decky Loader](https://decky.xyz). In Decky's settings, turn on **Developer mode** first.

**Easy way:** open the **Developer** tab, paste this into **Install Plugin from URL** and confirm:

```text
https://github.com/Fadel2000gazal/decky-price-tracker/releases/latest/download/decky-price-tracker.zip
```

**With [Decky Direct Updater](https://github.com/nukeador/deckyup):** press its search icon, type `Fadel2000gazal/decky-price-tracker` and choose **Install**.

## How to update
Decky Direct Updater finds new versions by itself and shows an **Update** button. Without it, install from the same address again. Your settings stay.

**Coming from Price Check (0.4.2 or older)?** This is the same plugin with a new name. Uninstall Price Check in Decky first, then install this one.

## What the box shows
I love how SteamDB's price tracker looks, so I wanted this to look like it. It is not made by SteamDB and has no connection to them.

- Today's price, when the sale ends, the lowest saved price, the sale before this one and the next big Steam sale.
- A graph you can zoom: pinch or use the buttons under it, and drag to move. Press or select a point with the controller or your finger to see the sale, price and dates.
- A list of past sales with their names (like Winter Sale), dates and prices, other editions of the game, and buttons for the full history on SteamDB and the game's page on Open-SteamDB.
- If Open-SteamDB doesn't follow a game yet, a button opens its request form with the game filled in. The Steam keyboard opens by itself. Type your email the first time and press Enter to send. The plugin remembers it on your Deck and fills it in next time, so you only press Enter. After that, you can remove it in the plugin settings. Please ask only for games you really want.
- Games without a price: the box says why. Games that are not out yet show the planned date and the same request button. A demo gets a button to the full game. Early Access games get the normal box with a small label.

![The box for a game that is not out yet, with the green request button](images/not-out-yet.png)

## Settings
| Top of the settings | Bottom of the settings | About page |
| --- | --- | --- |
| ![Settings for the country, dates and price box](images/settings-1.png) | ![Settings for the website buttons and the price source](images/settings-2.png) | ![About page with links](images/about.png) |

You can also move the box and choose its buttons. Here **Position** is **Lower on the page**, and all the website buttons are on:

![The price box lower on the page, with four website buttons](images/position.png)

## Where prices come from
- Price now: Steam.
- Past prices of games, DLC and bundles: the API of [Open-SteamDB](https://github.com/LOVAHE/Open-SteamDB), a free public archive for non-commercial use. It started in late 2026 and gives the last few price changes, so the history is still short. The plugin keeps them on your Deck, so the history grows. Open-SteamDB is not made by Valve, Steam or SteamDB.
- Dates of Steam's big sales: [Steam's own page for developers](https://partner.steamgames.com/doc/marketing/discounts/seasonalsales), checked once a day, so new dates come without a plugin update.
- Predicted next sale: a guess, not a promise. It uses how often the game goes on sale and if it joined Steam's big sales. With few past prices, the guess is weak.
- Packages, and anything Open-SteamDB does not follow: the price is saved each time you open the page.

Nothing is taken from SteamDB. Their rules do not allow it.

## Website buttons
Choose them in the plugin settings: SteamDB (on), Open-SteamDB (on), IsThereAnyDeal, GG.deals, or your own website. You choose which one is the main button. They only open the website.

## Good to know
- "Not known" under Start means the sale was already on when the plugin first saw it. Under End, it means nobody opened the page around the time it ended. For big Steam sales, like the Winter Sale, it shows the day that sale started.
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
- **Past prices:** [Open-SteamDB](https://steam.s-db.org/) by LOVAHE. If you like seeing them, please visit and support that project too.
- **Other websites the buttons open:** [SteamDB](https://steamdb.info/), [IsThereAnyDeal](https://isthereanydeal.com/) and [GG.deals](https://gg.deals/).
- **Icons:** [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0).

GitHub shows my account on the files because they were uploaded from it.

## Changing the code
The parts are in `src`. Run `sh src/build.sh` to join them into `dist/index.js`.
The code is vibe coded (written by AI) and under the MIT License.

## Support
The plugin is free, and it stays free. If you like it, you can support me on [Ko-fi](https://ko-fi.com/P2X52DFJL5). It is optional and unlocks nothing.
