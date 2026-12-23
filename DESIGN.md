---
name: fabio-claude-plugins site
description: A control-room strip board. Dark console, paper strips as the only lit surfaces.
colors:
  console: "#1a201e"
  rack: "#242c29"
  rack-deep: "#131816"
  rail: "#3d4945"
  chalk: "#e9eee9"
  chalk-dim: "#a9b6b0"
  ink: "#0f1412"
  paper: "#eef1ea"
  buff: "#f1cf79"
  coral: "#f0906a"
  violet: "#c5b4f4"
  blue: "#a4c8f1"
  green: "#a2d9ad"
  pink: "#f4a8b8"
  pen: "#bf2419"
typography:
  display:
    fontFamily: "B612, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 5.6vw, 4.5rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
  heading:
    fontFamily: "B612, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 4.6vw, 3.6rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  body:
    fontFamily: "B612, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: "B612 Mono, ui-monospace, monospace"
    fontSize: "0.64rem"
    fontWeight: 400
    letterSpacing: "0.13em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9em"
    fontWeight: 400
  pen:
    fontFamily: "Caveat, cursive"
    fontSize: "1.5rem"
    fontWeight: 600
rounded:
  strip: "2px"
  board: "3px"
spacing:
  gutter: "clamp(18px, 4vw, 56px)"
  sector: "clamp(72px, 10vw, 148px)"
  strip-gap: "8px"
components:
  strip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.strip}"
  masthead:
    backgroundColor: "{colors.buff}"
    textColor: "{colors.ink}"
  command-row:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button:
    backgroundColor: "{colors.buff}"
    textColor: "{colors.ink}"
    rounded: "{rounded.strip}"
    height: "46px"
  board:
    backgroundColor: "{colors.rack-deep}"
    rounded: "{rounded.board}"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
---

# Design

Recorded on 2026-12-22 from the built site in `docs/` (`docs/assets/site.css` is the source of every value here).

## Overview

The site is a control-room strip board, the kind that tracks flights on paper strips. Each mod puts hidden work on a visible strip, so the page is built from strips: the title is printed on one, each subagent or test module is one, and tables are stacks of them. The console is dark and the paper strips are the only lit surfaces.

Every plugin page tells the same story in the same order: the title strip with the install command, a live board that replays the work, the problem as four questions, the mechanism as numbered steps on a printed sheet, the real screenshots, details, and the install command again.

## Colors

- **Console** (`console`, `rack`, `rack-deep`, `rail`): the ground. Text on it is `chalk`, secondary text `chalk-dim`.
- **Paper stock** (`paper`, `buff`, `coral`, `violet`, `blue`, `green`, `pink`): strip colours. Text on any of them is `ink`; secondary text is ink mixed 74% into the strip's own colour, never grey.
- **One meaning per page.** A page declares what its strip colours mean and keeps to it. agents-progress: tier (violet Fable, coral heavy, buff careful, blue medium, green light). test-progress: state (paper idle, buff running, green passed, pink failed). better-compact: violet for the conversation and the fork, buff for the directed prompt, pink for failure.
- **Page colour** (`--page`): each page sets one stock as its own, used by the masthead, the closing section, the current nav item, focus rings and selection. Index buff, agents-progress coral, better-compact violet, test-progress green.
- **Pen** (`pen`): red, for ticks and step numerals on paper. On the console the pen is buff.

## Typography

- **B612** carries display, headings, body and the values printed on strips. It was designed for cockpit displays; figures are tabular.
- **B612 Mono** is for what a strip pre-prints: uppercase field labels, bay plates, tabs, nav and buttons. It never sets sentences or values with punctuation, where its wide full stops read as gaps.
- **JetBrains Mono** is for what a terminal types or prints: commands, inline code, protocol lines, tool calls, ledger keys. It is the face of the test-progress logo and of the mods' terminal screenshots.
- **Caveat** is the pen: the four questions, step numerals and prose captions under a board. A caption that quotes a tool call is set in JetBrains Mono instead.
- Display tops out at 4.5rem with tracking no tighter than -0.035em. Headings balance their lines.

## Layout

- Content sits in a 1240px wrap; the masthead and the closing section run full bleed.
- A section opens with a two-column head: heading left, lede right, bottom-aligned. Below 1000px it stacks.
- The live board comes first after the masthead, close enough to enter a 1440 by 900 viewport.
- One light region per page: the mechanism, on a paper sheet. Everything else is console.
- At 820px and below: the masthead's side tab is hidden (the nav already names the page), bays stack, ledger rows become stacked strips with their labels, code wraps, and screenshots scroll sideways at a readable size.

## Elevation & Depth

Strips lie on the rack: a 1px inner highlight on top and a soft drop shadow below (`0 10px 18px -10px`). The board is recessed with an inset shadow. Nothing else is raised.

## Shapes

Corners are 2px on strips and buttons, 3px on boards. Fields inside a strip are divided by 1px ink rules. A strip starts with a holder tab: a full cell in the strip's colour mixed toward ink, not a coloured border.

## Components

- **Strip**: tab plus body; the body is cells of label over value. Colour comes from `data-c`.
- **Masthead**: one giant strip in the page colour: side tab, title, an optional one-sentence summary, a column of boxed fields, and the install command as the last row with Copy. A retired plugin's page drops that row and closes with the uninstall command.
- **Board**: a recessed rack holding a live demo. It renders a poster state first and then plays; it pauses off screen, has a Pause control, and under reduced motion becomes a step-through. A caption names the mechanism step each event belongs to.
- **Step boxes**: small progress is ticked box by box with a red pen stroke. Large counts use a ruled scale filled with ink; an unknown total is hatched.
- **A failed strip is cocked**: offset sideways out of its bay.
- **Steps**: an ordered list on the sheet; each item is a circled pen numeral, text, and a figure made of a code block and the strip it produces.
- **Ledger**: a table whose rows are strips; the first column is the key in the page colour.
- **Stamp**: a release state such as Aposentado, set in B612 Mono capitals, paper colour on an ink block, beside the value it qualifies.
- **Icons**: one authored SVG set at 1.75 stroke, shared through a sprite in each page.

## Do's and Don'ts

- Do take every fact from the plugin's README.
- Do keep each strip colour to the one meaning its page declared.
- Do render a still, complete state before any motion.
- Don't put a label above a heading.
- Don't use a grey for secondary text on a coloured strip.
- Don't set versions, times or file names in B612 Mono.
- Don't animate width; scale transforms carry the bars.
