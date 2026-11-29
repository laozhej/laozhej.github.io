---
title: "Building a Single-File Three.js FPS Roguelike: FROSTBLOOM"
description: "After seeing a Three.js Call of Duty-style web game that felt thin, I built my own single-HTML, code-generated FPS roguelike to chase better combat feel."
pubDate: 2026-11-14
category: creative
tags: [Three.js, Game dev, FPS, Roguelike]
locale: en
translationKey: frostbloom-log
---

> Backdated to November 14, when this build wrapped up.

A few days ago I came across a Call of Duty-style web game someone built with Three.js. The idea was cool, but the content felt thin and the shooting never quite clicked. Since I already spend plenty of time on action and shooter games, I got the itch to make my own take—still in Three.js, still packed into one file, but pushed into an FPS roguelike with a punchier loop.

## Getting the gunplay and heat loop right first

The game is set at Kestrel Station on the ice moon Vael. You play as the last warden on watch during polar night, keeping the reactor alive across six surges of heat-hungry living crystal until sunrise.

To keep fights from going stale, I built three distinct weapons: the Kestrel-9 full-auto pulse carbine, the Breaker pump scattergun for close range, and the Aurora Lance charge-up rail lance that pierces a whole line of enemies. There are five enemy types—leaping Skitters, airborne Wisps, chain-exploding Bursters, chest-weakpoint Brutes, and The Monarch boss in the final surge with four attack patterns.

Survival revolves around suit heat. The colder you get, the thicker the frost creeps over the visor. Breaking Shards drops embers that both restore heat and charge the F-key Flare shockwave. After the first pass felt a bit punishing, I added out-of-combat reheating the next day: stay unhit for a few seconds and the suit warms itself back up, faster near the reactor. On Normal and Hard, though, self-reheating caps at 65% and 50%, so you still have to push in for embers and supply pods.

![FROSTBLOOM gameplay in Chinese HUD, holding the Breaker scattergun during Surge 1](/projects/frostbloom/06-hud-zh.webp)

## The roguelike layer is what makes it replayable

At the end of day one, with six surges and a boss in place, it was still just a straight wave shooter. On day two I built out the roguelike loop: each night opens with a three-choice draft from four E-key skill modules (Ember Sentry, Stasis Pulse, Thermal Charge, Overdrive), upgradable to Mk III later, and supply pods between surges now draw from a 54-card deck (up from 14) with rerolls.

Cards come in Common, Rare, Legendary, and my favorite tier, Pacts—strong effects with clear drawbacks, like Glass Cannon trading −30 max heat for +50% weapon damage. Adding gold Prime elites and eight per-surge anomalies—such as dense Whiteout fog where you rely on radar, Swarm waves, or double-drop Ember Storms—gave every run much more variety.

![FROSTBLOOM supply pod card selection showing Rare, Legendary, and Pact cards](/projects/frostbloom/07-upgrade-hover.webp)

## One HTML file, tuned by bots

There are no external images, 3D models, or audio files anywhere in the project. The arena, weapons, textures, shaders, sound effects, and music are all generated in code and bundled with Three.js via esbuild into a single ~1 MB `frostbloom.html`. Download it, double-click in Chrome or Edge, and it runs offline in English or Simplified Chinese (desktop keyboard and mouse only for now).

Easy, Normal, and Hard were tuned with headless Chrome scripts using imperfect bots with turn-speed caps, aim wobble, and reaction delays across three skill tiers. After dozens of runs per cell, Easy cleared 100%, Normal landed between 44% and 84%, and Hard settled between 3% and 28%. Because the bots pick cards at random and humans haven't playtested it extensively yet, individual card balance and real-player pacing still have room for tuning.

Both the source and standalone HTML are up on GitHub at [frostbloom](https://github.com/laozhej/frostbloom) and added to the Works page here. If you ever feel like a quick five-minute firefight in a browser tab, grab the file and stand a watch.
