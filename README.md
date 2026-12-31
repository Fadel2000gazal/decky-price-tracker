# Decky Price Tracker

See Steam's price history for your country, right on the store page of your Steam Deck. It is a free, open source plugin for [Decky Loader](https://decky.xyz).

![The price box on the ASTRONEER store page, under the HowLongToBeat box](images/store-top.png)

> ## ⚠️ This whole plugin is vibe coded
> I would rather it wasn't. But I'm not a programmer, I'm a complete beginner, and I wanted to fix this problem, so I did what I could: I used AI. **An AI (Claude) wrote the plugin's code and this page.** The ideas and decisions are mine.
>
> Expect mistakes, and please read the code before you rely on it.
>
> **If you're a real developer, please make this better.** Fix it, rewrite it, or build your own version from it. I'd be happy to see that.

**Go to:** [Install](#how-to-install) · [What it does](#what-it-does) · [Settings](#settings) · [Where prices come from](#where-prices-come-from) · [Good to know](#good-to-know) · [Help out](#open-source-use-it-change-it-help)

## Why I made it
The price plugin I used on my Steam Deck didn't show prices for my store region. I wanted Steam's own price history in my currency, so I tried to make it myself.

I love how SteamDB's price tracker looks, so I wanted this to look like it. It is not made by SteamDB and has no connection to them.

It is still an early version. So far I have only tried it on my own Steam Deck, and it is not in the Decky store.

## How to install
1. Install [Decky Loader](https://decky.xyz) if you don't have it.
2. In Decky's settings, turn on **Developer mode**.
3. Open the **Developer** tab, paste this into **Install Plugin from URL** and confirm:

```text
https://github.com/Fadel2000gazal/decky-price-tracker/releases/latest/download/decky-price-tracker.zip
```

Do you use [Decky Direct Updater](https://github.com/nukeador/deckyup)? Press its search icon, type `Fadel2000gazal/decky-price-tracker` and choose **Install**.

### How to update
Decky Direct Updater finds new versions by itself. Without it, install from the same address again. Your settings stay.

**Coming from Price Check (0.4.2 or older)?** This is the same plugin with a new name. Uninstall Price Check in Decky first, then install this one.

## What it does
It works on the store pages of games, DLC, packages and bundles.

- **Today's price:** if it is a good one, when the sale ends, and the lowest price so far.
- **Graph:** pinch or use the buttons to zoom, and drag to move. Pick a point to see the price and dates.
- **Past sales:** their names (like Winter Sale), when they started and ended, and the price.
- **Next sale:** the date of the next big Steam sale, and a guess for when this game goes on sale again.
- **Other editions:** what the other versions of the game cost now.
- **Buttons:** open the game on SteamDB, Open-SteamDB, IsThereAnyDeal, GG.deals or a website you choose.

### Games without a price
The box tells you why there is no price, and what you can do.

| Page | What you see |
| --- | --- |
| Not out yet | The planned date if Steam has one, and a button to ask Open-SteamDB to track the game |
| Demo | A button to the full game |
| Free game | "Free on Steam" and your website buttons |
| Not sold on its own in your country | A short note and your website buttons |

Early Access games with a price get the normal box, with a small "Early Access" label.

![The box on the page of a game that is not out yet, with the green request button](images/store-not-out.png)

### Asking for a missing game
Open-SteamDB doesn't track every game yet. When one is missing, press the green button. It opens their request form with the game filled in, and the Steam keyboard opens by itself. Type your email and press Enter to send.

The plugin remembers your email on your Deck, so next time you only press Enter. You can remove it in the settings. Please ask only for games you really want.

## Settings
| Top | Bottom | About page |
| --- | --- | --- |
| ![Settings for the country, dates and price box](images/settings-1.png) | ![Settings for the website buttons and the price source](images/settings-2.png) | ![About page with links](images/about.png) |

You can change where the box goes, what it shows and which buttons it has. Here it is **Lower on the page**, with all four website buttons on:

![The price box lower on the Slay the Spire 2 store page, with four website buttons](images/store-lower.png)

*I blurred the parts of these screenshots that are about me and my friends.*

## Where prices come from
- **Today's price:** Steam.
- **Past prices of games, DLC and bundles:** the API of [Open-SteamDB](https://github.com/LOVAHE/Open-SteamDB), a free public archive by LOVAHE for non-commercial use. It started in late 2026, so the history is still short. The plugin keeps what it finds on your Deck, so it grows.
- **Packages, and games Open-SteamDB doesn't track:** the plugin saves today's price each time you open the page.
- **Dates of big Steam sales:** [Steam's own page for developers](https://partner.steamgames.com/doc/marketing/discounts/seasonalsales), checked once a day.

Nothing is taken from SteamDB. Their rules do not allow it, so the plugin only links to them. Open-SteamDB is a different project, not made by Valve, Steam or SteamDB.

## Good to know
- **Predicted next sale is a guess, not a promise.** It uses how often the game goes on sale and if it joined Steam's big sales. With few past prices, the guess is weak.
- **The first visit to a game takes a little longer.** You see today's price first, then the past prices. After that, the saved prices show right away.
- **"Not known" under Start** means the sale was already on when its first price was saved. Under End, it means nobody opened the page around the time it ended.
- **"All-time low"** only shows when prices were saved since the release. If older prices may be missing, it says "Low since" and a date.
- **"Weekend deal" and "Special deal"** are names the plugin works out from the dates. Big sales like the Winter Sale use Steam's own dates.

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

### Changing the code
The parts are in `src`. Run `sh src/build.sh` to join them into `dist/index.js`.

## Support
The plugin is free, and it stays free. If you like it, you can support me on [Ko-fi](https://ko-fi.com/P2X52DFJL5). It is optional and unlocks nothing.
