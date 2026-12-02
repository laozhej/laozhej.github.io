---
title: "Letting Claude Run Free: CLOUDHERD, a Single-File Weather Sim"
description: "Right after writing my note on studying CS in the AI era, I handed Claude an open-ended prompt to design and build a Three.js simulation game—and the result made AI's pace feel very real."
pubDate: 2026-11-19
category: creative
tags: [Three.js, Claude, AI, Simulation]
locale: en
translationKey: cloudherd-log
---

> Backdated to November 19, when this build wrapped up.

Right after writing my November 18 note about studying computer science in the AI era, I tried a quick experiment. Since I had just wrapped up a Three.js shooter a few days earlier, this time I skipped the rigid spec and let Claude use its own imagination to design and build a simulation game, just to see how far current models can actually go.

What came out was CLOUDHERD, and it turned out far more complete than I expected.

## Playing as a young wind over a dry island

The premise it came up with is genuinely charming: Wrenholm hasn't seen a proper rain all summer, and you play as a young wind gliding over the island. Hold the left mouse button to pull nearby clouds together and carry them—while held, a cloud keeps its rain, so you can haul it right over the mountain. Let go over a dry field and any rain cloud of three or more starts pouring; stack seven or more and it darkens into a thunderhead throwing lightning.

Like the shooter before it, there are zero external assets. The sea, island, lighthouse, village, crops, clouds, rain, lightning, and even the wind, surf, and music (synthesized via Web Audio) are all generated in code and bundled with Three.js into a single ~1 MB `cloudherd.html`. Double-click it in a browser to play offline, in English or Simplified Chinese, with both mouse and touch support.

![CLOUDHERD in Chinese UI on Thursday's Fair Weather stage, watering fields while keeping rain off the square](/projects/cloudherd/10-hud-zh.webp)

## Seven escalating days and the Weather Shop

I expected a tiny "drag clouds over plants" toy. Instead it laid out a full seven-day week that introduces a new twist each day: Monday teaches flying and gathering; Tuesday opens four fields with wheat, sunflowers, pumpkins, and lavender drinking at different rates; Wednesday sparks wildfires in Whisperwood blowing toward the village; Thursday brings a village fair and laundry lines you have to keep dry; Friday flips the script and asks you to park thunderheads over lightning rods to power the lighthouse; Saturday has cannery smog you must blow apart before it turns rain acidic; and Sunday's Rain Festival fills the square's rain barrel to trigger The Great Rain across the whole island, alongside a sandbox Free Sky mode.

The next day's pass focused on making controls snappy—the wind tracks the cursor tightly and gathered clouds stay latched—and added levels 1–20, dewdrop currency, golden clouds, and the Weather Shop (four tools: Cloud Whistle, Cloud Peg, Weather Vane, and Rain Bell; six passive knacks; plus a little Breezling helper). That evening also fixed a real readability snag: Friday's three lightning rods were so thin they looked like lampposts from above, so we added glowing bolt markers and in-reach hints above each rod.

![CLOUDHERD Friday stage: holding a thunderhead over a marked lightning rod to charge the lighthouse](/projects/cloudherd/07-thunderhead.webp)

## What the finished file made me think about

All seven days also passed through a headless-browser autopilot across three skill levels—63 runs total, every one cleared—along with real mouse and touch input tests. To be candid, nobody has played the full week by hand from start to finish yet, and the Web Audio sounds have only been checked for error-free playback rather than tuned by human ears.

Even setting those caveats aside, watching an open-ended prompt turn into a single-file game with cohesive visuals, a seven-day arc, a progression shop, bilingual UI, and automated tests in two days made the pace of AI feel unmistakably concrete.

The mixed feelings I wrote down the day before feel much sharper now: as a tool, AI lets one person build small worlds that would have felt out of reach before; precisely because it can already do this much, figuring out what to study and practice next can't follow the old playbook anymore. Both the source and HTML build are on GitHub at [cloudherd](https://github.com/laozhej/cloudherd) and listed on the Works page here as a snapshot of right now.
