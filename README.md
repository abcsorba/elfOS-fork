# ElfOS · S/4CLAUS

A modern operating system for Santa's workshop, built for a hackathon.
ElfOS gives every elf one place to see how ready Christmas is, where Santa is, and what needs doing next. It wears the **S/4CLAUS** brand: *Central Logistics and Unified Scheduling System*.

This is a clickable browser prototype. All data is mock data and lives in memory, so a page reload resets everything.

## Run it

No build step and no server needed.

- **Locally:** download or clone the repo and open `index.html` in a browser.
- **Online:** turn on GitHub Pages for the `main` branch (root folder) and open the published URL.

Works in current Chrome, Edge, Firefox and Safari, on desktop and on phones.

## What's inside

| Page | What it does |
|---|---|
| **Dashboard** | Live Santa tracker on a dot-matrix world map, the candy-cane Christmas readiness bar, what readiness is made of, the Christmas Eve countdown with an advent calendar, overview cards for every module, your shift tasks and the bulletin. |
| **Toyworks** | Every toy batch from workbench to sleigh. Move a batch to its next stage or send helper elves, and readiness goes up. |
| **Workshop** | The production floor: four lines, six stations, crates you can open, elves at work, and the chain of command. Lumi leads Line 3. |
| **Mailroom** | Children's letters. Match each wish to a toy batch, or send it to Santa. |
| **Naughty list** | A pixel scroll of tonight's names between a nice pile and a coal bucket. Open a report, weigh good against naughty on the scale, then sign as nice, keep on watch, sign as coal, or ask for an apology. |
| **Stables** | The sleigh team in animated pixel stalls. Feed a reindeer, or rest a tired one and a fresh one takes its place. |
| **Brand** | The S/4CLAUS identity: name, logo, colours, type and principles. |
| **About us** | The team, plus the server room where the maintenance crew keeps everything running. |

### Things to try

- **Search everything:** press `Ctrl+K` (or `Cmd+K`) and look up a toy, a child, a reindeer or an action.
- **Ho ho ho:** type `hohoho` anywhere and the sleigh flies across the screen. With sound on, the whole Jingle Bells chorus plays while it flies.
- **Snow and sound:** toggle them with the buttons in the top bar. The snow drifts away from your pointer.
- **Every action shows its effect:** confetti, stamps, a live feed of what just happened, and a readiness number that counts up.

## The team

Built by **Akos**, **Dani** and **Rajmi**. You'll find all three as pixel elves on the About us page, keeping the servers alive.

## Easter eggs

<details>
<summary>Spoilers</summary>

- **Hidden friends:** ten faint gold sparkles are hidden across the pages. Hover one (or tap it on a phone) to meet a pixel character from Christmas folklore and public-domain stories. Find all ten for a surprise.
- **The server room:** on About us, Akos carries transports from DEV to QAS to PRD, Dani fixes cables up a ladder, and Rajmi chases a bug. Catch the bug yourself.
- **What it runs on:** the status bar at the bottom of every screen shows system `S4C (800)` and a transaction code for each page. Type a code into search, like `/nZLIST` or `/nSM50`, or just search for `sap`.
- **The logo:** hover the reindeer in the top-left corner.

</details>

## How it's built

Plain HTML, CSS and JavaScript, with no frameworks and no dependencies.

| File | Contents |
|---|---|
| `index.html` | Page structure, pixel sprites (inline SVG symbols) and all views |
| `styles.css` | Embedded pixel fonts, layout and the S/4CLAUS theme |
| `app.js` | All behaviour: tracker, modules, effects, sound, search and easter eggs |
| `data.js` | The dot-matrix world map used by the Santa tracker |
| `icon.svg`, `icon-32.png`, `apple-touch-icon.png` | Tab and home-screen icons |
| `fonts/` | Licences for the bundled fonts |

Navigation uses the URL hash (`#dashboard`, `#toyworks`, `#workshop`, `#mailroom`, `#naughty`, `#stables`, `#brand`, `#about`), so every page can be linked to directly.

All pixel art is drawn in code as SVG rectangles or CSS, so there are no image files to manage. Animations respect the system's reduced-motion setting.

## Fonts and credits

- Press Start 2P, Pixelify Sans, VT323 and DM Sans are all used under the SIL Open Font License. Licence texts for the pixel fonts are in `fonts/`.
- Jingle Bells (1857) is in the public domain.
- The hidden characters come from folklore and public-domain stories.
- SAP and S/4HANA are trademarks of SAP SE. This is a hackathon prototype and is not affiliated with SAP.
