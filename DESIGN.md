---
name: LOG Project Management
description: The site follows LOG's brand book. One thin line, one orange dot, night for places and paper for people.
colors:
  night: "#13212f"
  night-2: "#1b2c3d"
  night-line: "#3a4e62"
  night-deep: "#0b131b"
  night-ink: "#f2f4f1"
  night-muted: "#a3b3bf"
  night-rule-soft: "#2a3d50"
  paper: "#e7eae6"
  paper-2: "#f4f5f2"
  ink: "#15202b"
  slate: "#53606a"
  rule: "#b8c0c2"
  rule-soft: "#d3d8d6"
  works: "#f89e2d"
  works-light: "#fbc48a"
  works-deep: "#97580c"
  sign-ink: "#15202b"
  logo-grey: "#77787b"
  logo-orange-deep: "#f67b1c"
  danger: "#b3261e"
  map-fog: "#1d2a3a"
  map-sea: "#2f4a63"
  map-building-face: "#3a4858"
  map-road-national: "#9db1c6"
  map-road-regional: "#b4c4d4"
  map-road: "#e3ebf2"
  map-road-major: "#ffffff"
  map-sky: "#4a6178"
  map-sky-zenith: "#121922"
  map-tree: "#3e5a52"
  map-tree-lit: "#557466"
typography:
  headline:
    fontFamily: "'Rubik', 'Assistant', system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.6rem + 2.6vw, 3.5rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  section:
    fontFamily: "'Rubik', 'Assistant', system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.6rem + 2.6vw, 3.5rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  row:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.35rem + .4vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0"
  subhead:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.35rem + .4vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0"
  figure:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.6rem + 2.6vw, 3.5rem)"
    fontWeight: 300
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  title:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.35rem + .4vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0"
  legend:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.05rem + .3vw, 1.25rem)"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.05rem + .3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.6
  prose:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.05rem + .3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: "'Assistant', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  control: "8px"
  button: "999px"
  surface: "0"
  map-frame: "26px"
spacing:
  line: "1.5px" # drawn in whole device pixels: 1 on a plain screen, 1.5 on a retina one (header.php sets --line-w)
  rule: "1px" # on the site a hair is the same weight as the line (--rule-w: var(--line-w)), only fainter
  dot: "10px"
  gutter: "clamp(20px, 5vw, 88px)" # the site (base.css); the book keeps the token's clamp(16px, 4vw, 56px)
  section: "clamp(72px, 9vw, 144px)"
  page: "clamp(48px, 5.5vw, 88px)" # from the opener to what the page starts with
  header: "84px"
  header-phone: "68px"
  container: "1600px" # the site; the token stays 1320px
components:
  button: # one thin line round the word, on the site and in the book
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.button}"
    padding: "0.8em 1.65em"
  button-primary: # one thin line round the word, one to a screen
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.button}"
    padding: "0.8em 1.65em"
  field:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.85em 1.1em"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.slate}"
    rounded: "{rounded.control}"
    padding: "0.6rem 1.25rem"
  chip-active:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink}"
  title-band:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink}"
    typography: "{typography.headline}"
  row:
    textColor: "{colors.ink}"
    typography: "{typography.row}"
    padding: "clamp(1.25rem, 2.2vw, 1.9rem) 0"
  white-sheet:
    backgroundColor: "{colors.night-ink}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
  night-section:
    backgroundColor: "{colors.night}"
    textColor: "{colors.night-ink}"
---

# Design System: LOG Project Management

## Overview

**The source is the brand book.** The book is a live page at `/brand` (`page-brand.php`, `inc/brand-book.php`, `template-parts/brand/*.php`, `src/brand/`). It has fourteen chapters, and the site is built on them. When the book and this file disagree, the book is right and this file is stale. The site's templates and the book draw the same components (`log_line()`, `log_circle()`, `log_dot()`, `log_icon()`, `log_logo()`) from the same tokens (`src/tokens/tokens.json`), so a change to a rule lands in both.

**The idea: we are the junction.** LOG connects planning, people and execution. The logo's O is a roundabout seen from above, cut into four quarters. Lines are roads: thin, one weight, running to the edge and crossing. One orange dot sits where something happens. A line that turns from grey to orange is a plan leaving the paper.

**Two grounds.** Night (navy, asphalt at night) is for places: the home page from the map to the footer, the projects page and every project (LOG, 24.12.2026), every page's opener, the menu, the control company. Paper is for people and reading: about, careers, contact, knowledge. Orange is spent once.

**The measure of clean** (LOG's director, 29.12.2026, with a page drawn by their own hand: "the design isn't clean enough, and more and more elements are born on the page. Give up the many and do a lot with the few: not two dots, not two divisions, several stripes; right alignments"). On the site this comes before anything else in this file, and before the book where the two differ. The book follows it in two things so far (29.12.2026): no dot after a headline, and the site's flat button. Its own line, orange from the left edge to the dot, stays as LOG settled it (2.12.2026). For a day (31.12.2026) the openers followed the book instead: an orange line, a light figure, a printed ground. Where LOG drew the page itself, the drawing decides; the book gives what the drawings don't show: rows, steps, orange glass volumes.
- **One dot to a screen.** It stands where the two lines of an opener cross, `--dot-x` wide, and nowhere else: none after a headline, none at the end of a line.
- **One line across and one division.** Both thin and grey from end to end; orange never runs along them. Sections are parted by air and by their titles, not by lines.
- **One quiet figure**, as large as its third of the page, a step off the ground (`--quiet`), with its word under the line in the same tone and width. It is ground and not text; a hidden sentence says it to a screen reader. Home is the exception: over the map the count is Assistant Light in white, because the dark one couldn't be read there (itay, 30.12.2026).
- **Every page has the same division:** the hair goes down from the dot at the same third on every opener, also where nothing is counted. The third then holds what belongs beside the words: the offices on the contact page, the country on the control company's, the way back at its foot. Nothing stands over a headline, on the home page's chapters and on tiles too.
- **The headline is as wide as its two thirds** and stands on the line with the figure, their feet at one height.
- **What can be a word is a word:** filters, search, the map's groups. No frame, no plate, no glass, no sign beside it.
- **The logo never moves** (LOG's second mail of that day). It stands beside the menu's button, on the start side, at the same pixel on every page, over the map, in the open menu, on the password page and through every scroll; on a phone too.
- **A button that is needed has one template:** the same capsule, height, line and word size on every page, always on the start edge under what it belongs to. One to a place, and no second way to do the same thing beside it (no copy-link, no "search" word beside the search, no call over the footer's call).
- **Each thing is said once.** A project's tile is a picture, a name and, under it, one line; a city the name already says isn't in the line. What was found in a search stands beside the name of its kind, and no row repeats it. What a job is stands under its title and nowhere else. No bullets: a list is rows with a hair between them.
- **Before adding anything, take something away.** If a screen needs a second dot, a second line or a caption to be understood, its content is wrong.
- `node tools/check-joints.mjs` fails on two dots or two full lines within one screen, on a logo that moved and on a button of another kind. The map's projects are LOG's O and are not counted; a chart's dots are data.

**What the book's review of 14.12.2026 settled.** The book follows these, and the site wherever the measure of clean doesn't say otherwise:
- One gap between a head and its content, and the same gap from the content to the closing line. Content fills the height between them instead of floating in it.
- Every screen is exactly the window's height, and nothing stands closer to its edges than the margin.
- The O marks where we are or frames a person or a figure. It is never an ornament: no quarter-arc opens a quote, no empty circle fills a space.
- No line without a job. Lines part rows; a short line under a text, or one that stops just short of a photograph, goes.
- Subheads are Assistant SemiBold 600 at 1.15 leading and no tracking (in the book: `.bk-page`, `src/brand/brand.css`). ExtraBold read as dense beside Rubik Black.
- The orange at the start of a closing line is short and one length on every page. It is not a progress bar.
- An axis carries its number above the line, a tick on it, and its words below.

**What the recording of that review added (heard 23.12.2026).**
- At rest a headline stands on the same edge as the label over it and the sentence under it. It may arrive tilted; it lands flat, and nothing tilts it after.
- One orange dot to a sheet, and always on a line: where two lines cross it explains why part of the line is orange. Until 29.12.2026 another one closed the headline; LOG's measure of clean took it out.
- Lines stand between rows only: none over the first row, none after the last, where the closing line already is.
- Rows gather round the line that parts them, as far above it as below. They are not stretched to the edges of the page.
- One division per sheet: a sheet in two columns or three keeps it to the foot. A sentence that belongs to all of them runs the full width.
- On an axis the station we are at is orange whole: number, tick and dot.
- The chapter line down the side is a hairline that fades before the corners: dashed ahead, whole behind, one orange dot on it. It must not close a frame round the sheet.
- No element appears once. An outlined word, a dash as a bullet or a loose arc has to come from the language and return, or go.
- **What meets, meets exactly** (LOG, 29.12.2026). A dot's middle is the middle of its line, a hair starts on the line it hangs from, an opener's title and figure stand over their line at one distance. Three rules keep it so. Every width comes from `--page`, the page without its scrollbar, never from `100vw` (the build fails on it). `header.php` gives the dots and ticks (`--dot`, `--dot-s`, `--dot-l`, `--tick`, `--tick-s`) the line's own parity in the screen's pixels, so (line - dot) / 2 is always whole. And a line that grows runs from edge to edge or ends at a dot. `node tools/check-joints.mjs <address>` measures every meeting on every kind of page, with and without a scrollbar; run it before a merge that touches layout.
- A line that draws itself is complete when the sheet is at rest, wherever on the sheet it stands.

**What a pass over sheets 19 to 60 with the same eye added (23.12.2026).**
- A line is a whole number of screen pixels (`--line-w`, `--hair`). A fraction draws the same line at 1px in one place and 2px in the next.
- A row's words stand in the middle between its two lines, and a sample stands in the middle of its row, level with its name.
- A line that connects ends on the thing: on the swatch, on the photograph's edge, on the end of its column. Never just short of it, never past it.
- Things of one kind have one size: four pictures in a row are equal in width and height, and their texts share one pattern.
- Paper has no shadow. A hairline is enough to part paper from paper; only glass over a picture has a soft one.
- A slide, a post and a letter shown in the book keep the book's own rules inside them.

**One value for one job (itay's note on the footer, 23.12.2026).** In the book, on a whole sheet:
- The footer's words stand half way between its line and the foot of the window.
- A row has 12 over its words and 12 under them, measured to the letters, not to the line box: Hebrew sits low, so the padding is 10.5 and 13.5.
- A name stands 14 under its picture and its text 4 under the name. A table's head stands 14 over its line.
- Running text comes in four sizes: 14, 16, 20 and 28. Headlines, large figures and what a specimen shows are apart from it.

The book's chapters, and where each lives on the site:

| | Chapter | On the site |
|---|---|---|
| 01 | How to use the book | Six questions before a page is designed: place or person, the one thing, which template, where text starts, which line, what to check. |
| 02 | The idea | The junction: the dot where an opener's two lines meet, the same in the footer and the menu, the roundabout that opens the home page. |
| 03 | Tone | Copy rules below (Writing). |
| 04 | The logo | `log_logo()` in the header, menu and footer. |
| 05 | Colour | Colors. |
| 06 | Type and grid | Typography, Layout. |
| 07 | The thin line | The Line System. |
| 08 | Grounds | Night for places, paper for people. |
| 09 | Photography | Photography. |
| 10 | Icons | Icons. |
| 11 | Data | Stage rows, timelines, figures. |
| 12 | Social | Not on the site. |
| 13 | Examples | The footer follows the cover; team cards follow the team slide. |
| 14 | What we don't do | Do's and Don'ts. |

**The book on a phone and in Safari (23.12.2026).**
- Nothing that is read is under 13px on a phone. A drawing may shrink with the screen, its words don't.
- What covers the page stands where Hebrew lines end, not where they begin, and steps aside while you read on (the chapters button).
- Specimens that are compared stay in one row or in even rows: never three and a fourth alone.
- Specimens in one row fill their columns: a photograph is as wide as the line beside it, so every column has the same two edges. A name stands clearly nearer to its own specimen than to the one under it.
- A word inside a sheet never outgrows the sheet's title. Yes and no on sheet 10 have the size of the values' names.
- A drawing behind a sheet fades before the footer. The footer's words never stand on roofs.
- Safari paints a sheet only inside its own box: the space round the drawing is the sheet's border, never its margin. Safari also writes letter-spaced Hebrew in an SVG backwards: only figures are spaced there.

**The site on a phone and in Safari (23.12.2026).**
- Whatever a finger presses has 44px to land on. A small link gets it as room round the word, never as a larger word (`@media (pointer: coarse)` in pages.css).
- One finger always scrolls the page, over the map too. Two hold the map: the ground under them stays under them, wherever they land.
- A picture beside words shrinks until it is whole; it is never cropped by the window's side.
- Nothing is cut with three dots in a phone's list: a row has the height for a second line.
- Small words over a drawing stand on night, not on its lines.
- On its side a phone is too low for one screen per chapter: the chapters follow one another as plain sections, and the bar with the two worlds steps out.
- A grid of one column is `minmax(0, 1fr)`, never `1fr`: in Safari one full-bleed line widens the whole column.

## Colors

One palette for the site and the book (`src/tokens/tokens.json`). Two families, night and day, and one orange.

**No colour outside the tokens.** CSS reads `var(--…)` and makes a shade or a shadow with `color-mix()` between tokens; JS reads `tokens.js` (`color`, `alpha`, `mix`). Shadows and scrims are night-deep at an opacity, never black. `npm run build` runs `src/tokens/lint.mjs` first and fails on any raw #hex, rgb() or 0x colour in `src/`; a mask or a light temperature is marked `colour-ok: <reason>`.

### The pairs the book allows
- **Ink on paper** (13.6:1): text, the default.
- **Night ink on night** (14.8:1): text on dark.
- **Sign ink on orange** (7.7:1): an orange box always carries dark text. Never white on orange.
- **Orange on night:** an accent on dark. A word, a number, a line, the dot.
- **Slate on paper** (5.3:1), **night muted on night** (7.6:1): secondary text.
- **Never:** orange as text on paper (2.0:1), paper as text on orange. Orange that has to be read small on paper is `works-deep` (4.7:1).

### Night and day
The night family is `night-*`; the older `plate-*` and `legend-*` names are aliases in tokens.css.
- **Night** (`night`): the dark ground.
- **Raised night** (`night-2`), **night line** (`night-line`), **night deep** (`night-deep`): one surface up, a line on night, and what lies behind the page.
- **Hairs** (`hair`, `hair-strong`, `hair-ink`): translucent lines. `hair-strong` is the structural line on night; `hair` the rule between rows.
- **Paper** (`paper`, `paper-2`), **ink** (`ink`), **slate** (`slate`), **rule** (`rule`, `rule-soft`): the day family.
- **Sign ink** (`sign-ink`): text on orange and on white sheets. A night world never swaps it.
- **Danger** (`danger`): field errors only.

### Named Rules
**One Orange.** Orange marks one thing on a page: the dot. After that it marks state (the line under the current world, a focused field's line, the stages a project has passed, a link inside a sentence, the half of LOG's O that stands for the current world) and LOG's work on the map. It is never an ornament and never a second accent beside the dot.

**The Token Swap Rule.** Night is made by reassigning tokens on a container (`paper` becomes `night`, `ink` becomes `night-ink`, `slate` becomes `night-muted`, `rule` becomes `night-line`, `works-deep` becomes `works`). Components follow by themselves. Never write a night variant of a component by hand.

## Typography

**Two families, as LOG approved them in the brand book (v3).** Rubik for the headline, Assistant for everything else. Both are open-source (OFL) variable fonts, self-hosted in `assets/fonts/`, a Hebrew and a Latin file each. The figures and punctuation every Hebrew page writes stand in a small third file (`*-core.woff2`, cut by `tools/font-core.py`), so the full Latin file is fetched only for a page that needs it.

Five voices, each with one job:
- **Rubik Black 900** (`--font-headline`, `--fw-headline`): headlines only. Two to four words, with no period.
- **Assistant SemiBold 600** (`--font-display`, `--fw-subhead`): subheads, h3 and h4, a story's parts, with no negative tracking. The headline above them is the one heavy thing (the client's note on the book, 14.12.2026). The site sets this in `base.css`, over the token.
- **Assistant SemiBold 600** (`--font-display`, `--fw-medium`): labels: buttons, captions, counts, the page number. Assistant's 500 reads as regular, so labels never use it.
- **Assistant Regular 400** (`--font-text`): reading.
- **Assistant Light 300** (`--font-figure`): big numbers and numbering. Not sentences.

Rubik is wide and heavy where the narrow face before it was not: headlines top out at 56 on the site and keep their tracking near zero (`--track-headline` -0.01em). Assistant sets small for its size: body text is 20px on the site.

### Hierarchy
One scale, in `tokens.json`: sizes `--fs-*`, weights `--fw-*`, leading `--lh-*`, tracking `--track-*`, and `--type-*` roles in tokens.css to use with `font:`. No stylesheet sets a size outside it. The book's type sheet (chapter 06) lists every level with its size on the site, a slide and a post. Sizes below run from a 375px phone to a 1366px screen.

**The site sets four of them** (itay, 22.12.2026: many font sizes on one screen is what makes a page look unmade). `base.css` maps every `--fs-*` token onto four sizes, so a role can keep its name and still land on the scale; the book keeps the full set for its sheets.

- **Headline** `--fs-headline` (36 → 56px), h1 and h2: every title in Rubik Black, and every big figure in Assistant Light.
- **Subhead** `--fs-subhead` (24 → 28px), h3, h4 and title: the name of a card, a step, a value, a row; quotes and the one-sentence statement in Light.
- **Text** `--fs-text` (18 → 20px), lead and base: everything that is read or pressed.
- **Small** `--fs-small` (16px), small and micro: captions, labels, meta, numbers inside small circles. Nothing is smaller, apart from MapLibre's attribution.

Two things are drawn larger, once on a screen: an opener's title and its figure, both measured by their ink to fill their columns (`inc/ink.php`). Before reaching for a size, tell two things apart by weight, colour or space. A figure inside a block of text (the build steps, a card) is set in the text's size, SemiBold; only a figure with room of its own takes the headline size.

### Named Rules
**The Period Rule.** A headline carries no dot at its end, on the site or in the book (LOG, 29.12.2026): `log_title()` takes the period off and keeps a ? or a !. The page's dot is the one on the line.

**The Touching Rule.** A large figure that stands on a line touches it and is not cut by it. Round figures (0, 3, 5, 6, 8, 9) are drawn below the baseline, so they are lifted by that much (`log_bk_figures()`, `.is-round`). In the book the chapter's name hangs from the head of its number, not from the line, so a name of one line and a name of three open alike. What is level is the highest ink of each: a lamed that rises over its line is what meets the number's top, not the letters beside it (LOG, 24.12.2026). The number says which chapter it is, so no small label stands with them.

**The Ink Rule.** Rows that share an edge share it by their ink, not their boxes: a headline moves out by its first letter's side bearing (`log_bk_title()`, `--bearing`). A label stands close over its headline and the sentence under it takes more air; the two gaps are never equal.

**The Tabular Rule.** Every number is set with tabular numerals. Grid references are isolated left to right inside RTL text.

### Writing
From chapter 03. Open with what is, not what isn't. Write at eye level, exact in numbers and terms, and say what is hard too. Gender with a period: את.ה, מנהל.ת. No words that mark age ("צוות צעיר", "דינמי"). Before publishing: could a competitor sign the sentence almost unchanged? If so, sharpen it. No hyphen before a number in Hebrew: rephrase.

## Layout

RTL throughout; "start" is the right edge, "forward" is left. **One edge:** the header, the map's tools and the words beside it, every opener, section and the footer start and end on `--edge-x`, whatever the window: a gutter of clamp(20px, 5vw, 88px), and from 1776px up the container's 1600px centred. **One rhythm:** `--gap-section` (clamp(72px, 9vw, 144px)) between any two sections and under a hanging picture, `--gap-page` (clamp(48px, 5.5vw, 88px)) between an opener and what the page starts with. No page sets its own. They live at the top of `base.css`. The header is 84px (68px on phones) and hangs over a navy strip that the page's opener continues.

**Every inner page opens on one sheet** (`template-parts/opener.php`, `src/styles/opener.css`), LOG's own drawing of the projects page. One thin grey line crosses the window at 55% of its height. The title fills the two thirds on the start side; its size comes from its own ink (`log_set_title()`), so its first and last letters stand on the column's edges. What the page counts fills the third on the end side, in a tone a step off the ground, its foot level with the title's, and its word hangs under the line at the same width. A hair goes down from the line between the two columns, and the one dot stands on the crossing. Under the line, on the start side: a sentence, and the page's actions. A page that counts nothing has the line and the dot and no hair. A place behind the sheet (a project's photograph) is greyed under one even night layer; a picture of people hangs below the sheet into the paper, in colour. On a phone the figure and its word are one quiet line over the title and the hair goes. A page that is only its opener (404) carries its night down to the foot, so the foot's line gets a screen of its own.

**The projects page is LOG's page** (`template-parts/finder.php`, `finder.css`): the opener, and under it one row of plain words: the search, the groups, the map. No boxes, no plus signs; the chosen word is orange. "התמונות להמחשה" stands at the foot in the small size.

**The control company is told in one drawing** (LOG, 24.12.2026: a page of its own, plain and informative, with diagrams and not photographs; `page-control.php`, `src/control/`, `control.css`). Some three hundred and seventy dots stay in the window beside the words and change with them: the country, half of it still dim, which the page's own line goes down over and lights; the stuck projects turned hollow; three lanes, of which only the broken one is drawn, its projects packed behind the gap; the gap closed and all of them running; and the bodies sitting down in the four arcs of the logo's O. The page's one orange dot goes through all of it, always at one size, and it is LOG. The words under the drawing say only "התרשים להמחשה". The country stands where a page's figure does, so this opener has none. The method is four small drawings of the same twenty-eight dots. The three roles are words alone, with no hairs, the current one bright. On a narrow window the drawing stands over the words and one role shows at a time. Nothing is pinned by script, reduced motion gets each drawing standing finished, and without the script the words stand alone. No photograph and no film on this page.

**Below the opener a page is a run of titles and air** (LOG, 29.12.2026). No line crosses the window between sections: the title stands on the start edge, its lede under it, then the content, and `--gap-section` parts one from the next. **The page divides in three, never in half:** a side column is one third (`--third`) and what it serves takes two; a list is never three equal columns: it runs down the wide side, and the note on a row, or the last paragraph of a long text, stands on the third (About, 31.12.2026). Rows and words start and end on the page's edges (`--edge-x`), and rows are parted by air. A plain page (the legal pages, `page.php`) stands its text on the two thirds; when it has three parts or more their index holds its place on the third. Under 900px everything is one column.

**Steps stand on one axis** (`.process`; the book, sheet 06): one line across the window, a light number over it for every step, the names under it, and the one dot on the last step, where the line leads. The line doesn't start at a dot (LOG, 27.12.2026). No ticks and no circles. From 900px up all the steps stand in one row. Two steps are never joined: the way into LOG has five (`log_careers_path()`), the home task and the professional interview apart. On the home page the build's four steps share one line and the dot goes along it with the scroll (`.build-rail`). Under 900px the steps are rows with their number beside them.

**Lists are the book's rows** (`.rows`; the book, sheet 08, "הערכים"): a light number, the name in Rubik Black beside it on the first third, what is said of it on the other two, and a hair between two rows, inside the margins and never over the first or under the last. Values and expertise; open jobs are the same rows without a number.

**A row that leads somewhere answers in its name:** under the pointer the name takes a small step the way it leads and stays lit, and its neighbours step back (`src/styles/touch.css`). No arrow (LOG, 27.12.2026), no line, and no word that turns orange (LOG, 28.12.2026).

**The home page is the map**, full viewport, and the opening screen carries nothing else (LOG, 23.12.2026): no headline, no search, no filters, no figures. The map fills the window, with nothing across it (itay, 30.12.2026: the strip under the map made the page worse). On it, at the bottom: "על לוג" at the start, and at the end side the three groups, תכניות אסטרטגיות, התחדשות עירונית, תכניות מתאר, as buttons of the one template on a night ground, with the map's own signs beside them. A chosen group's button turns orange; a second press shows everything again. The page's H1 and lede are in the markup for a screen reader and a search engine, and show when there is no WebGL. Searching and filtering by stage or authority live on /projects, where there is a list to filter. The group a project belongs to comes from its domain (`log_map_areas()` in log-core).

**The home map** opens north up on Gush Dan and stays north up on every flight. The north sign is there only when a press does something: in the opening view there is none, and once the map has moved, come nearer or turned, it comes up and a press brings the opening view back. The wheel zooms towards the pointer with no key to hold, and the browser never zooms the page under it. Scrolling down goes back out as far as the opening view, and the next scroll goes on down the page, whose first chapter carries on with the same move. On touch one finger scrolls and two move and pinch (`pinch()` in scene.js). **The map can be dragged wherever it shows** (LOG, 27.12.2026: down to Eilat): from a sign too, and in the drive's chapters, where the page scrolling on brings the picture back to its place (`pull` in drive.js). The middle of the picture never leaves the country, on the first screen either (`keepIn()` in scene.js; LOG, 29.12.2026: dragged south, the map flew off past Eilat), and nothing turns or tilts the map while a hand has it. **A project up close is shown the way "how we work" shows its plan:** the camera comes down to it, the boundary draws itself, the ground fills, the buildings inside rise in orange, the city goes quiet, and its name, facts and stage stand on the start side over the night (`.hero-focus`). **Those words use three sizes and no more:** the name at the headline size, what it is and its facts at the base size, the labels at the small one. The facts are the project page's own rows (`.facts`): a quiet label and the figure with its unit after it in SemiBold; the stage is the last row, in words. A name of two parts ("מתחם 13 – קריית אליעזר") stands on two lines without the dash. The line and the groups leave while a project is open, only the map's signs stay, and all come back with "חזרה למפה". A press on its sign goes on to its page. Zooming in on a project by hand ends in the same place. The browser's Back closes it, and Back from its page returns to it on the map. The scene slides the picture (`setShift()`) so the plan stands in the middle of what the words and the tools leave free; at 1000px and under the words stand under the picture, and the picture rises to the middle of what they leave, however many lines the name takes. Orange on the map means one thing, what LOG plans: the plans' ground, the buildings standing in them and the quarter of every sign that says its stage. From the opening view a plan is a breath of orange on the ground inside a thin orange edge, its buildings are copper, and its O stands at its corner (Markers, below). A plan takes a building whole or leaves it. **A plan on open ground gets blocks of its own** (LOG, 27.12.2026: "in many projects the building doesn't come up"): the houses on the map are OpenStreetMap's, and many plans are for land with none. `src/hero/massing.js` lays volumes in thin orange lines with night faces on the plan's own direction, off the houses, the roads and the water, wherever more than 12% of the plan is open; a plan of open spaces stays open. They are an illustration and not the plan's massing, so "הבינוי להמחשה" stands beside the map's i as long as they do (`.map-note`), and the build chapter's note says it too. Round a project up close the city lies low (`LIE_LOW`), so the project stands alone the way a model stands on its board and no tower hides it. The sign says where it leads only under the pointer; the link beside the project says it all the time. The rest of the city is drawn in the night's own blue, and its side streets come up only near the ground. The opening draws the whole city in orange and lets it cool until only the projects are left lit. A plan over 6 km² gets a faint ground and lights nothing, and its edge fades down among the streets, where it would read as one more road. The real strategic plans are 17 to 154 km long: the camera backs off until a plan is whole, looks straighter down the higher it stands, and a group's view holds the whole of every big plan. Zooming by hand never opens a plan larger than the opening view. In the country view one thin line draws Israel's land border, without Judea, Samaria and Gaza (LOG, 24.12.2026), and the roads beyond it step back. A city's name hangs on its own city's sign, out to the sea or to the east, never over another sign; a group on the map brings only its own cities. A sign fades out before the header and is never cut by it. Every full-screen chapter keeps the same air under the header and over the window's foot (`--screen-pad`).

**The drive.** The map stays pinned behind the first chapter and the scroll moves its camera (`src/home/drive.js`): from Gush Dan straight up to the whole country, which stands upright on the map's side of the window, north up, every project's sign drawing itself in turn. The first chapter is set like every opener, over the map: one thin line crosses the window, the motto stands on it on two thirds, the dot is on the crossing and a hair goes down from it. Under the line one sentence at a time, and on the end third one figure with its word under it, the number of projects, light and large in the page's white; it counts up once, by the clock, as the projects light, so a page left half way never shows a wrong number. No chapter numbers and no dot after a headline (LOG, 29.12.2026). The second chapter dives into one real plan and "how we work" plays out on it one step at a time: the boundary draws itself, the site fills, and the buildings inside rise, in orange glass. The plan's area, its housing and the way to its page stand with the text of their step (its real stage is on that page: the rail is the only progress line on this screen); nothing is written on the map. The rail is the line the title stands on: the dot goes along it as far as the work has come, and at the last step it stands at the page's third.

**The home chapters share one level** (31.12.2026, after LOG's drawings of 29.12.2026 and the book's "every title starts at the same point"). "How we work", the practice areas and the control company each stand on one line at the same height (`--level`, `.level` in `areas.css`), with the dot where the page divides, so from chapter to chapter only what is said and drawn changes. Everything else hangs under the line. With reduced motion two chapters can share a screen, so there the line stays out.

**The practice areas are one drawing at three heights** (itay, 30.12.2026; a town and not a street: LOG, 27.12.2026). `log_planned_city()` (`inc/planned-city.php`) draws a town in one view from above. What stands is a dark, quiet volume and what is planned is orange glass with a line to every storey (the book, chapter 12); at every height all that lies inside the plan's boundary is lit. `src/home/areas.js` moves a camera over it. The chapter stands in the window and the scroll takes the camera up: one plot, building by building (renewal); the whole town inside one line (master plans); several towns inside another (strategic plans). An area on another plot gets a stop of its own, from the near to the far. The title and the names stand on the start third; the name at hand is bright and has one short sentence with its count. The plan at hand hangs from the title's line by its far corner, exactly on the dot, and the camera climbs round that point; on a wide window nothing is drawn over the line, and a plot with towers hangs a little lower, so their tops end under the dot (31.12.2026); the line crosses the whole window and never moves. A plan's boundary is a whole line. It is no real town and no LOG project. On a narrow window the drawing stands between the line and the names. **After it the control company:** the camera has gone up to the whole country, in dots, on the end third. The line under the title stands still; the scroll reads the country from north to south, a stretch for each of the three roles: what has been read is lit, and the role at hand is the bright one. The roles are always there, one under the other, and the way to the company's page stands under the last of them, on the start edge (`src/control/scan.js`). No photograph there (LOG, 24.12.2026).

**No screen between two chapters is empty** (`src/home/story.js`). Each chapter lies over the end of the one before it and comes up out of its night: first its ground, then its words, so two texts never show through each other. Everything follows the hand both ways and stops with it; at a stop it rests, so it can be read. With reduced motion or without the script each chapter is one still screen with everything on it. A machine that can't keep up gets fewer pixels while the scroll moves the camera, never fewer frames, and the map is whole again as soon as the page rests (`pace` in `scene.js`).

**The footer is the page's ending, exactly as LOG drew it** (29.12.2026, 19:16; built 30.12.2026). "בואו נדבר" stands on the one line under a third of the window (grey), the dot on the crossing, and the round pause button at the line's other end. Under the line are four rows of one pitch (86px at 1473): on the wide side one grey sentence, then the phone, the mail and the address in one large size, Light; on the last third four names, each with a grey note on the page's left edge, on the same baselines. The hair ends on the last baseline. The city's lights are grey and low, under the line only. No button, no networks, no "לאן עכשיו?", no knowledge centre here: the drawing has none, so nothing is added without LOG. The counts are the site's own. Contact, which is the talk itself, keeps its low footer of two rows (itay, 30.12.2026).

**No line down the page.** The switch line that ran down every page's margin and filled with orange was taken out (22.12.2026): a long orange line competed with the page.

Below the map, content is rows, not grids of boxes, parted by air. **The projects page** (LOG, 24.12.2026) is night like the home page. One row of plain words holds the free search, three filters (plan type, planning status, client) and the way to the map; what is chosen is orange; under 1100px the filters fold into one word. In the gallery the night stands behind the row up to the header, so the cards leave under one edge and no slice of a picture shows round it. The filters live in the address, so a filtered list can be sent. The map in it is the home map, framed on what the list shows, with the same signs and the same way into a project: there is one map on the site. **Said once.** A page doesn't give the same fact twice on one screen: a job's team, place and scope are one line under its title, as in the list; an article's kind and date stand under its title only; the contact page's footer leaves out the offices the page has just given. Dates are digits, 22.12.2026. **A project's page** opens on its place, and then on its plan the way "how we work" shows one: lit ground, a whole boundary, orange buildings, the city low and quiet round it.

**The clients** stand in one slim band on night, with no lines round it: government bodies first, then authorities, developers and the rest; every logo light grey at one optical size, its own colours under the pointer. On a paper page the same band is on paper.

Project tiles use an auto-fill grid (min 300px) and say four things on four lines: the place and the domain, the name, the stage line, and under it the stage's name with one number at the other edge; on a phone a project in a list is a row (a small square picture, then its name, place and stage), so a list reads as a list. Knowledge items are rows too, with or without a picture: what it is and when, the title and a line, the picture, the arrow. The featured one leads above them. Search results are grouped the way sections are: the group's name and its count in the start column, the rows beside it.

Breakpoints: 1180px (the two worlds lose their second line), 900px (header collapses, the two worlds move to a fixed bottom bar), 760px (home: legend on top, tools at the bottom; steps go vertical), 700px and 560px (forms, team circles shrink to 148px, two across).

## Shapes

**Two radii.** `--r-control` (8px) for what you type in and for chips and tags; `--r-button` (a capsule) for the one drawn button of a screen (below). Photographs, cards, sheets, dialogs and the maps are square; the home map fills the window, with no frame.

**A control is a word.** State is said by the orange of the word or by its weight, not by a fill or a frame. What you write in, and the one button of a screen, are drawn in one thin line.

**No plates.** Figures, facts, offices, quotes and counts are type and rows. Not navy boxes.

### The Line System

The book's thin line (chapter 07; `inc/lines.php`, `src/styles/lines.css`). Every line and circle has one weight, `--line-w` (1.25 units on a book sheet; on the site whole device pixels, 1px on a plain screen and 1.5px on a retina one, set by a script in `header.php`, so no line comes out thicker or softer than its neighbour; `lineW()` in `src/lines/weight.js` for a canvas): thin, so it reads as drawn, not built. It runs to the edge, and cuts square: lines cross, they never round off. Each kind marks one thing, and a line nobody can name the meaning of doesn't go on the page.

- **Solid** (`log_line()`): what exists or was approved. Page structure, axes, a finished stage.
- **A plan's boundary is a whole line, never dashes** (יפעת, 28.12.2026: planners draw "the blue line" whole, and so do we, in orange), on the map, in a drawing and in an icon.
- **Dashed** (`log_line( 'dashed' )`): only what doesn't exist yet, or a reference line such as an average. Never decoration, never on a photo, never around a person.
- **Switch** (`log_line( 'switch', [ 'at' => 40 ] )`): grey until the point where LOG comes in, orange from there. In the book; on the site it is the rail of "how we work".
- **Dot** (`log_line( 'dot' )`, `log_dot()`): the line ends in a filled orange dot, `--dot` 10px, no ring. One orange dot on a screen of the site, on its crossing, `--dot-x` wide; on a chart every dot is data. On the map a project is the O and not a dot (Markers). So it is in the book: the drawn city's projects (`log_city()`, `pins` and `sign`), the pin on a photograph and the rules on sheets 35 and 39.
- **Cross** (`log_line( 'cross' )`): a second line cuts straight through, the dot on the crossing. In the book the orange runs from the left edge to the dot and the grey goes on to the right, on the specimen of sheet 33 as on every opener.

**The hair.** Between the rows of a list or a table the book draws a thin grey rule (`--rule-w`, in `rule` or `hair`). It is never ink and never a frame. On the site rows are parted by air and the hair is left for the fields of a form.

A circle is a line that closes (`log_circle()`), at the same weight however big it gets:

- **Full:** a counted number in Assistant Light, in the book. On the site a step is a plain number on its axis.
- **Dashed:** what is planned and hasn't happened. Never around a person.
- **Split:** a person: four quarters cut where the logo's O is cut, orange and grey in turn. Team cards.
- **Halves:** a person in black only.

No filled circle bigger than the dot, no thick circle, no gradient circle, no ring around a dot, no circle inside a circle (except a photo inside a split circle), and no circle as an ornament.

## Photography

Two kinds (chapter 09).

- **Films** (30.12.2026, after itay missed the life the site had lost): home has the city at dusk in a chapter of its own after the practice areas (`home/film.js`, `film.css`): it stands in a frame as large as a drawing and the scroll opens it to the whole window, then one sentence stands on one line. Careers opens on towers going up; every page but contact ends on the city's lights under "בואו נדבר", grey as LOG drew them. The other films keep their colour, being the one thing on the page that isn't drawn; night lies over it only where words stand (`tools/video-contrast.py`, 4.5:1 at the lightest frame). The round button over the footer's line stops them all. The old rule greyed them.
- **Home's text in the chapters:** the title; the name of the step or area at hand, the one medium line; and all that is read, in one weight, size and colour. A figure is part of the text, not a second style.
- **Places:** aerial and city pictures. A place that carries text is greyed and takes one even layer, from light paper to night (`grayscale(.85)` under the scrim: the opening of a page; the films and a project's opening is the exception, below). Small text on a place is white, never grey or orange, and the layer thickens to night behind it: 4.5:1 over a white roof, measured on the pixels (the book, 24.12.2026). In the book, glass on a photograph carries 66% night for the same reason (`--on-photo`). No layer without text on it.
- **People:** natural colour, daylight, no layer and no grey. On a team page a person stands in the split circle. No line crosses a face.

Real pictures only: LOG's people and LOG's projects. A project without a photograph shows a real Israeli city, never a drawing (itay, 24.12.2026), until LOG uploads its own in the project's "featured image": then the stand-in goes by itself.

- The stand-ins are one series: `tools/project-photos.py` brings every frame to the same evening (one middle tone, black on the night, colour leaning to navy and amber). A new one goes through the tool and into `SOURCES.md`. No religious or national landmark, no place across the Green Line, and no developer's or contractor's sign in the frame.
- A project gets a picture of its own city when there is one, and otherwise the one shown longest ago (`log_project_standin()`): neighbours never match, and the tile and the project's page show the same picture.
- They are not LOG's projects, so one quiet line says so wherever they show: "התמונות להמחשה" (`log_standin_note()`). It leaves with the last stand-in.
- The theme's own pictures are WebP in two or three widths (`tools/webp-sizes.py`), and the browser takes the one that fits (`log_gallery_img()`, `log_standins()`).
- A project's opening keeps the picture's colour. Its words stand at the foot, so the layer is night under them and under the header, and nearly clear between. Small words there are white, and everything holds 4.5:1 over all 26 pictures (measured 24.12.2026).

## Icons

Eighteen marks in one family (chapter 10; `inc/icons.php`, `log_icon()`): a 48 box, the thin line at any size, round joins, one orange part, dashes only for what isn't built. A new icon follows the same rules.

The small interface marks are drawn the same way, as masks in tokens.css: close, plus, minus. **There are no arrows anywhere, on the site or in the book, its eighteen icons included** (LOG, 27.12.2026: "it's not in our language"), no carets and no chevrons, in a glyph, a mask or a character. **No word that is pressed has a line under it, and no line under a word turns orange** (LOG, 28.12.2026). A way onward that stands alone (the links under a chapter, the way back, "ניווט", "לראות במפה") is a word in ink, 44px tall, that steps back a little under the pointer; a link inside a sentence is an orange word a weight heavier; the open one of two views is the orange word; north is the letter צ over the dot; the way down is a short line; next and previous are words. Where something opens into the control company the thin circle turns (`log_ring_glyph()`). No filled silhouettes, no second icon family, no emoji.

## Components

### Buttons
On the site and in the book (`src/styles/controls.css`, over the sizes of `buttons.css`): **one button to a screen is drawn, in one thin line round a capsule 52px tall, and every other way on is a word (`.link-more`, `.back-link`)** (LOG, 29.12.2026). No glass, no light, no shadow. The search is a sign and a place to write. **Nothing over a live scene (the home page's map, the projects map) blurs or blends what is behind it**: `backdrop-filter` and `mix-blend-mode` make the browser read the whole screen back for every frame, and on a laptop they cost more than the scene itself (measured 24.12.2026: 20 frames a second with them, 60 without). The header over the map is 99% opaque and not whole: with a whole one Chromium leaves out a strip of the live map.
- **Primary (`.btn--primary`):** the thin line round the word. One to a screen.
- **`.btn` is the same capsule.** Only the cookie banner's two answers are words.
- **It stands still** (LOG, 23.12.2026): no fill under the pointer; the full line is laid round it from the right. A press sinks the button a hair. While a form is on its way the line goes round until there is an answer.
- **Focus ring:** 3px outline, 3px offset, `--focus`. It is an accessibility mark, not a line of the language.
- **The keyboard sees what it stands on:** nothing focused stops under the header, the phone's bottom bar or the cookie banner (`--foot-clear` in base.css), and a row still waiting for the scroll shows itself at once (motion.js). The cookie banner comes right after the skip link. The pause button in the footer rests the films, the clients' strip and the menu's drawing.
- **No accessibility widget:** the law asks for an accessible site and a statement in a prominent place, not a button. The statement is linked from every page's footer.

### The map's groups (home)
Straight on the map (`.hero-panel`; it took the place of the line with words of the day before, itay 30.12.2026): "על לוג" at the start, and at the end side the i, near and far (north joins them once the map has moved) and the three groups as buttons, each on its own night ground so streets never run behind a word. The chosen group is orange, line and word. With a project open the groups go and the signs stay. At 700px and under the groups stand one over the other, the signs beneath. /projects has the signs alone. The map's credit opens over the row for its five seconds (the licence asks that it be seen).

### Markers
A project on the map is LOG's O (itay, 24.12.2026, chosen from three: the client doesn't like dots there and asked for something of theirs; `src/hero/sign.js`). A thin ring of four quarters, one for each stage of the work, as on the book's page about the O: the quarter the project stands in is orange, the ones behind it are bright, the ones to come are dim. 12.5px across in a 1.5px line. No disc, no dot.
- **A small halo** (itay, 25.12.2026: "small and fine") lifts it off the roads: warm light that is strongest at the ring and gone 15px past it, with quiet night inside the ring so no road runs through the O. It comes a moment after the O lands and opens a little under the pointer. It is light, never a disc: no edge, and nobody should be able to say where it ends. One fall, written twice (`.hero-pin::after`, the canvas's signs in `scene.js`): change both.
- **From afar the O stands for the plan; from near it opens into it.** Under 16px on screen a plan isn't drawn and its O stands on its place. From there to 24px the plan's own outline and ground come up, and the O moves out to the outline's corner and stays there as its handle, at the same size at every height. Each plan opens by its own size, in the shader and in the page by the same measure.
- **Two signs never lie on each other.** The ones that would touch become one O, a little larger (20px at most), with one orange quarter: the stage where most of them stand. An open plan's O takes another corner when its own is taken or out of the window, and keeps it as long as it can.
- **Pointed at,** the O grows, all its quarters come up, its plan lights and its name rises on a night label over a thin stem. An open plan is pressed anywhere on its ground; one that takes most of the window only at its O. A finger gets 44px, and the sign nearest to it answers.
- **Over the whole country** (the opening, the drive's first chapter) the same O is drawn on the canvas, and each one draws itself quarter after quarter as it lights. In the page they land the same way.
- With a project up close only its own O stays, and it is the way to its page. A project's page carries the same sign on its plan.

### Rows
Practice areas, jobs, values, roles, footer destinations: a name and its words, parted by a hair. Under the pointer the name steps on a little and the other rows step back. No line, no plate.

### Figures
One figure to a screen: an opener's, the home page's projects. A project's numbers are rows in its facts, not a wall of figures.

### Chips and tags
A choice is a word everywhere, in a form too, orange when it is on. No tags.

### Fields
The site's search is a sign and a place to write (Buttons, above). A field in a row of its own (a filter) is the thin ink line closed around the place to write, 8px corners, light paper inside.

**A form is one light sheet ruled into places to write** (itay, 27.12.2026: the row of separate dark boxes looked dated; `base.css`, both forms). Grey hairs between the fields, 8px on the sheet's own corners, the label inside each field over what is written, never a placeholder in its place. The thin ink line closes only round the field you are in, and the thin orange line is laid under it from where Hebrew starts. An error turns that line danger red and is said inside the field, for an address or a number already on the way out of it. A choice of a few is all in view (`.choices`): outlined in grey, night when chosen, 44px tall. The message grows with what is written. Under the sheet the consent, and under it the button on the start edge. The recipients of the contact form are a table in פרטי קשר, never in the code.

### Cookie banner
A raised night sheet in the start corner, the two answers plain words of the same weight. It is the quietest thing on the page, never the brightest, and never the first: it waits until the page has come to rest (`src/consent.js`), on the home page until the camera has landed. On the home map it stands above the page's line, never over it. On a phone it lies at the foot, under the three groups, until it is answered.

### Navigation
- **Header:** fixed, transparent over the map, navy once the page scrolls. The menu button first, at the start edge: three thin lines, no word and no box, the middle one drawing in when you point at it. The logo beside it, and the two worlds alone at the end side. "בואו נדבר" is in the footer, not here (LOG, 27.12.2026). On a phone they stand the same way, side by side.
- **The two worlds:** project management and the control company, standing on either side of the O of LOG's logo, four quarters in the thin line (`template-parts/twin-nav.php`; LOG, 27.12.2026). Each half belongs to the world beside it. On a page of neither world the O wears the logo's own colours; in a world, or pointing at one, that world's half is orange and the other white. On phones the same O stands in the middle of a fixed two-cell bar at the bottom. The names stand alone, with no line under them (LOG, 28.12.2026).
- **Menu** (LOG, 24.12.2026: the earlier one, with its table, boxes, arrows and city photograph, "didn't feel like our language"; `src/menu.js`): a full-screen night sheet with one grey line, one orange dot and one drawing. The names stand in a column and share out all the height between the logo and the foot, as large as it lets them (LOG's drawing, 29.12.2026), one of them lit; on a phone they keep the headline size. LOG draws the unlit ones almost at one with the night; they are links, so they stop at 3:1. It stands on the thin line, which comes in from the start side's edge, stops at the dot, the middle of a field of the control company's dots. Every drawing keeps to one circle in the same column under every name (LOG, 27.12.2026): the logo's O in dots, four quarters cut straight, orange at the top right and the bottom left, white in the other two. Of LOG's two sizes itay chose the small one (`RING` in menu.js, the large is 0.268). By the window's foot the circle closes in rather than be cut. The field draws what lies down that road: under the projects the country itself in dots, without a circle, LOG's real projects in orange (both LOG's drawings); under the others the circle: lanes crossing one gate, the O round one table, lines of text, a team in rows, light going out in rings. Pointing at a name, or reaching it with the keyboard, moves the line to it and the dots walk into its drawing. It opens on the page you are on, or on the projects. Beside the lit name, on its baseline, one small line: "אתם כאן", or how many projects there are. Two sizes, the names and the text. No other numbers, no arrows, no boxes, no photograph, and nothing is said twice: the two worlds are rows, and "צרו קשר" stands alone (LOG, 29.12.2026). At the foot the search, a sign and a place to write, and the phone and the mail beside it on the same middle line; on a phone, under it, at its two edges. On a phone the drawing stands beside the names, in what the longest of them leaves. The top bar has the header's own measures, so the logo stays put when the menu opens and the three lines become the two that cross.

### Stage row and steps
A project's stage is said in words, "שלב 3 מתוך 4" and its name (LOG, 29.12.2026: the four-part track was one more line). On the map the O's quarters say the same.

### Team
`template-parts/card-person.php`: the photo in a round frame (176px, 148px on phones), the name and the role under it. Without a photo the circle holds initials.

### Motion
**One set of values (itay, 23.12.2026: "pleasant and professional").** The site and the book move by the same clock: the times are tokens, the rest is in `src/motion-values.js`. New motion picks from here and adds nothing.

| What | Value |
|---|---|
| `--t-touch` | .3s: an answer to a pointer, a finger or the keyboard |
| `--t-land` | .6s: a dot or a small mark |
| `--t-enter` | .9s: words and rows |
| `--t-scene` | 1.2s: a headline, a picture, a line across the page |
| Curves | arriving `expo.out`, drawing `power3.inOut`, moving the window `power2.inOut`, the dot `back.out(1.7)` |
| Distance, start, gap | 20px up; at 88% of the window; .08s between neighbours, closing up so the last starts by .48s |

- **Everything comes out of the line** (itay, 31.12.2026: "micro-animations of quality"). It is laid first; what stands over it rises from it, what hangs under it comes down from it, and the dot lands last.
- The headline speaks first, the picture and the rows follow.
- Motion brings to life what is already on the page. It never adds an element to it.
- Nothing is missing when a sheet comes to rest, and what the window has already passed is simply there: it doesn't play unseen. Nothing keeps moving where nobody sees it: a circle that turns inside a hidden loader, or a strip that runs off screen, cost the live map a third of its frames on a laptop (measured 24.12.2026).
- Hover answers with one thing only, the thing that says what a click does. A press gives a little. What isn't a link doesn't react to the pointer.
- A drift belongs to photographs and to a chapter's number. Words never drift.
- The opening of the site and of the book are the only scenes with a clock of their own.

**On the site** (`src/motion.js`). Everything arrives once and in the order it is read: the line, the headline, the picture, the rows, and the orange dot last. Whatever comes into view together shares one queue, so neighbours follow each other instead of starting at once; what the window jumped over simply stands there, and nothing the visitor already sees blinks out to come in. An opener draws itself: the line from the start side, the title and the figure rising out of it, the figure's word and the text coming down from it, the hair, and the dot where they have met. The ending does the same. The hair between two rows is laid as its row comes, and a picture settles inside its frame as it unrolls. Headlines rise out of line masks. Pictures unroll from their top edge. A project's stage runs along its line as far as the project has got. Circles close counter-clockwise, the way traffic turns in a roundabout (`src/lines/draw.js`). Figures count once (`src/fx/count.js`). On the map the signs land one after another from the middle out, after the opening and when a group is chosen.

**One way between pages.** A navy sheet rises, the name of the next page stands up on the thin line, and the next page arrives under the same sheet (`html.is-covered`, set in the head). The sheet's line lies where every opener's line lies, so it stays and the sheet clears around it. A name that is the next page's headline (a project, the control company) grows along the line into it, each of its lines taking its own words; another headline takes its place from below. Home has no opener, so there the sheet lifts. From the map to a project it is the same sheet, over a camera that goes on down. Links are fetched while the pointer rests on them.

**A pointer gets one answer.** It is all in `src/styles/touch.css`. Round a button, a map group and the field you are in, the thin line is laid from where Hebrew starts. A word that leads somewhere takes a 6px step the way it leads, and the way back steps the other way; in a list the others step back. A picture comes nearer. The ending's call is answered by its dot. Whatever is pressed gives a little. In the header the half of the O beside the world you point at turns orange. Nothing follows the pointer and nothing speeds up with the scroll.

**The first moment of a visit** is judged like any other screen (itay, 25.12.2026). Film it from the first frame, on a fast line and on a slow one, before calling a page done.
- Every page is night from the first paint, the browser's own bars too. No white flash, no lighter blue before the darker one.
- **Nothing shows and then goes.** What the script will bring in is held back from the first paint (`motion.css`), and shows by itself after 2.4s if the script never comes.
- **The headline is first.** Whatever the first window holds under the opener comes after it: a picture, a form, a list.
- The logo is whole or not there. On the first page of a visit it is put together in the header; until then its place is empty.
- **The home page opens on the city at night** (`src/home/roundabout.js`), once per visit: traffic goes round a roundabout for as long as the map needs, so there is no loader. The camera rises, the roundabout lights up and becomes the logo's O while the city goes, so the night is never empty, and it lifts on a map that is whole. Only then does the map fly, from the country down to Gush Dan, where the visitor can see it. The two take turns through `src/home/opening.js`, and no one waits long for the other. Any key, click or scroll skips it.
- No plan lies on the dark before its land is drawn.
- **The map's credit is on the map** (itay, 27.12.2026: not in the footer). OpenStreetMap and OpenMapTiles ask for it: it stands open for five seconds on the first map of a visit, or until the map is touched, and folds into a small i in the panel's last cell (`src/hero/credit.js`). Any new page with a live map takes `template-parts/map-credit.php`.
- **The flight has nothing left to prepare.** The shaders are made ahead for the buffer they really draw to (the glow's, not the screen's: they are different programs), the city's tiles are sent off screen, and the signs near home are made unseen. The flight is drawn on fewer pixels and the map sharpens once the camera stands. The signs land once. The cookie notice waits until after that. Measure it on a dense screen (ratio 2): on an ordinary one the same Mac hides all of it.

Lenis smooths the wheel. Reduced motion turns all of it off and shows everything.

What keeps it fast on a slow machine: transforms and opacity only; what plays while a page is still being built (the home's opening) is a finished picture that the browser moves by itself (Web Animations), so no long piece of work can stop it; the map sends the city's tiles to the graphics card one piece a frame while it waits, not all at once as the camera lands; a piece held back from the first paint (`motion.css`) is released from its safety animation as soon as motion.js sets its opacity, because a finished animation that still fills keeps its element on a layer for the life of the page; a vector drawing that is revealed or moved (`.card__art`) sits on a layer of its own, so it is rastered once. Pieces further down wait by a class (`.waits`, `.waits-rolled`) and not one by one from the script, and the script stops for breath (`src/breathe.js`) between one long piece of work and the next.

## Do's and Don'ts

### Do:
- **Do** start from the book: find the sheet that is closest to what you need and follow it.
- **Do** build with `log_line()`, `log_circle()`, `log_dot()`, `log_icon()`, `log_logo()` and the tokens before writing new CSS.
- **Do** give every page one headline, one line and one dot, and count them on every screen.
- **Do** make night by swapping tokens on the container.
- **Do** grey a place under its layer, and leave people in colour.
- **Do** set every number in tabular numerals.

### Don't (chapter 14):
- **Don't** add a third colour for variety.
- **Don't** recolour, stretch or redraw the logo, or use it as a graphic element, a frame or a background. Its O turns in one place, over the map while the map loads (`log_ring_glyph()`). It stood in the home headline too until 22.12.2026; it came out by the client's rule that a circle is there only when it marks something.
- **Don't** put a second orange dot or a second line across on one screen, apart from a chart.
- **Don't** run a line over a face.
- **Don't** draw thick lines or filled frames. A rounded corner only in a thin line, on a button.
- **Don't** let text leave its frame.
- **Don't** put a ring around a dot.
- **Don't** stop a line in the middle of the page without a reason.
- **Don't** put a number, a label or a panel on the home map. What is counted stands beside it.
- **Don't** cut a number, a logo or a title with a line, or stand one behind the other.
- **Don't** draw a circle, an arc or a line that marks nothing.
- **Don't** use a second icon family, emoji or glyph characters as icons.

## Open
- The about opener counts the team only from eight people up, so a half-entered team doesn't read as a small firm.
- The about page's opening picture is a stand-in until LOG picks a team photo.
