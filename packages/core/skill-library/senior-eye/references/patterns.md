# AI slop patterns: the rest of the catalog

The less frequent patterns for each of the eight review questions. Use them with the walk in SKILL.md, which holds the main rules 1–18.

Same rules as the main file: check the design system and brand sources first, because anything they define is not slop. Report only these named patterns, give each its solution from [solutions.md](solutions.md), and never edit code. Look at the screen first and use the code only to locate and measure. Checks marked *rendered* need the screen seen; when only code was read, list them under "Not verified".

Each pattern below has a measurement key in `.slop/measure-<width>.json` (written by `scripts/measure.mjs`); report what the key shows, with its value:

| Question | Keys |
| --- | --- |
| Q1 | `heroTemplate` (report the set when `matches` ≥ 3), `identicalCards`, `cardOffRhythm`, `page.horizontalOverflow` |
| Q3 | `fonts`, `uppercaseElsewhere`, `crushedTracking`, `skippedHeading` |
| Q4 | `pills` (inline, under a button), `placeholderText`, `skeletonPlaceholder`, `emojiIcon` |
| Q5 | `hardOffsetShadow`, `hoverHeavyShadow`, `borderPlusWideShadow`, `sideAccentBorder`, `glassCard`, `scales.radii`, `radiusMismatch`, `nestedRadius` |
| Q7 | `infiniteAnimation`, `blinkingCursor`, `hiddenOnLoad.hiddenOnLoad` (content waiting for an entrance animation before scrolling: not a finding by itself), `scales.transitionAll` |
| Q6 | `defaultIndigo` (the framework's default indigo or violet on buttons; out when a documented brand sets it) |
| Q8 | `smallBodyText`, `bodyLeading`, `lineLength`, `skippedHeading`, `smallTarget` |

## Q1 · Is the structure designed, or the obvious arrangement?

| Report | Why | Not when |
| --- | --- | --- |
| Identical icon-heading-text card grids, bento grids whose cells were sized before their content existed, and the hero metric strip (huge number, small label, supporting stats) | Equal cards give every point the same weight; a bento's cell sizes come from the template, not from what is inside; the metric strip is a familiar landing-page template | A metric that explains the product, with enough context to mean something |
| The stock hero, as a whole: pill above, centered headline, one-line subtitle, primary button plus a secondary "Learn more", and a glow or blob behind. Report the set when at least 3 pieces are present, counting only pieces the designer score keeps as findings (a pill whose text is in the copy document is not a piece) | The assembly is the strongest sign of a generated page, even when no single piece matches another pattern | — |
| A magazine costume on a product that isn't a magazine: an operational UI, a dev tool, or a landing for a course or product for developers dressed in giant serif display, serif numerals in prices and stats, cream paper, and a tracked-caps kicker over every block | Type must match the job; for warmth make one material decision, not the full costume | Genuinely editorial surfaces: docs, essays, magazine |
| A card in a row whose title or action sits at a different height from its neighbors' (`cardOffRhythm`): the text-only card in an icon grid whose title rides up, a button out of line with the rest | The row stops reading as one set; it is the arrangement a model leaves when one card lacks the element the others have | The card is deliberately different in size or role (a featured card spanning two columns) |
| Layout breakage: content overflowing its container, text covered by another element, clipped menus and popovers, cards flush against a scroller edge, body text touching the page edge, unbalanced opening columns (*rendered*) | These break use of the page, not only its look | — |
| A panel left with the system scrollbar: sidebar, index, dropdown list or chat pane that scrolls and shows the default gray bar (`panelScrollbar`) | The bar is there because nobody designed the panel; in a fixed navigation it becomes a gray stripe that cuts the design and takes width. Solution: hide the bar and keep the scroll, or a thin designed bar that appears on hover; when nothing shows the list continues, a soft fade at the edge does | The page's own scroll; code blocks and data tables that scroll sideways |

## Q2 · Is the background or imagery atmosphere filling space?

All patterns for this question are in SKILL.md, rules 5 and 6.

## Q3 · Is the type a decision, or the default?

| Report | Why | Not when |
| --- | --- | --- |
| Default fonts with no product reason: Geist, Space Grotesk, Manrope, Plus Jakarta Sans; display serif (Playfair, Lora, Instrument Serif) on a dev tool, SaaS or dashboard | Every AI page draws from the same few faces; a scanned interface takes a legible sans with tabular numerals | The font comes from the design system or brand; genuinely editorial surfaces. **Inter is never a problem:** it is a legible neutral sans that designers choose on purpose. When the brand or design system sets it, leave it out of the report; otherwise write one line under "Needs human direction" suggesting the team confirm the choice |
| Uppercase text elsewhere: whole titles, quotes, body text, and short uppercase text not attached to a title (a line under a button, an attribution, a label under a number) | Capitals are tiring to read in anything longer than a label | Column headers inside a data table; a documented decision; if only a token defines it, say so in the finding |
| Flat hierarchy: every size between 14 and 18px, hierarchy left to shades of gray | The page becomes hard to scan | — |
| Small text in bold: any text at 24px or less set at weight 600 or more; up to 24px the heaviest weight is medium (500). Above 24px bold is allowed, though not recommended (`smallBold`) | The model reaches for bold to make labels, headers and table heads stand out; at small sizes bold turns into dark blotches that compete with the headings, and many bold bits flatten the hierarchy | A word emphasized in bold inside a paragraph |
| A hero headline that fills the first screen by itself, pushing the buttons to the fold. In code-read mode estimate it on a 1440×900 screen: largest h1 font-size × number of lines × line-height ≥ 450px (half the screen height) is reported; below that, list it under "Not verified" with the estimate, never under "Checked and not found", because the code cannot show the real wrap | No room is left to explain the offer and show what to do next | — |
| Headings ending on a stub line, paragraphs ending on one word (*rendered*) | They read unfinished; `text-wrap: balance` / `pretty` fix them | — |
| Icon boxes executed carelessly: the icon not centered on the first line of its text (2–6px off), text spilling over the box, or a radius that ignores the box size. An icon inside a square or circle is a normal design choice and is never reported by itself | Icon boxes must align to the typography | — |

## Q4 · Which small texts, numbers, dots and badges have no job?

| Report | Why | Not when |
| --- | --- | --- |
| Skeleton placeholders: 3+ empty gray bars or boxes standing where content should be, in a card or a section (`skeletonPlaceholder`). They are placeholder content like `[ photo ]` (rule 6): always reported | A loading skeleton left on a finished page reads as unfinished, the same as placeholder text | A real loading state shown while data arrives |
| Helper text under a button or input, as likely slop | Situational: some landing-page buttons carry it to complete something, but most of the time it is slop | It completes what the action means on a landing-page CTA (what happens after the click) |
| Emoji used as icons, or stuck on headings, buttons and bullets | The same few emoji stand in for icons on every AI page (🚀 ⚡ 🔒) | — |
| Strikes, underlines and highlighter swipes over words that delete or annotate nothing, including striking through the "wrong way" side of a before/after comparison | They are decorative emphasis, not deletion or annotation; the comparison already says which side is wrong | Real edit history (a changelog, a diff of a real document) |

## Q5 · Are strokes, shadows, glows and radius stamped on everything?

| Report | Why | Not when |
| --- | --- | --- |
| Divider lines with no careful spacing around them, or separating almost everything | Models apply dividers grotesquely and without well-observed spacing | — |
| A card shadow that turns heavy on hover: blur jumps to 10px or more and at least doubles (`hoverHeavyShadow`, e.g. 3px → 15px) | The lift is the framework's default hover for every card; heavy shadows make a flat grid look like floating tiles | — |
| Hard offset shadow: crisp, unblurred, offset 4px or more | It is the neobrutalist default many AI tools reach for | The whole style is deliberately neobrutalist |
| Soft shadow on a panel that sits beside the content and covers nothing: side navigation, a floating sidebar, a filter panel, repeated cards (`panelShadow`) | The model adds a soft shadow to every panel by reflex to lift it off the background; on a panel that covers nothing, the background tone and the space around it already separate it, and the shadow only adds a blurred halo that makes the screen look like a template | What really sits over the content: opened menus, popovers, modals, tooltips, toasts. There the shadow shows the layer above |
| One surface defined twice: hairline border plus wide shadow; cards inside cards, each with its own surface and padding | Both devices define the same edge; nesting adds noise and depth | — |
| Radius that ignores the element's size: max-radius pills everywhere, extreme card radius, borders that die at the corners | Radius is judged by aesthetic heuristics, not rigid defaults; large radii squeeze content and make every card alike | — |
| A pill next to a small-radius control in the same group: a control with radius ≥ half its height beside one with radius under 0.3 of its height, in the same row and 24px apart or less (a pill selector beside 8px buttons) (`radiusMismatch`) | The component came ready from a library with its own radius, and nobody fitted it to the page's radius scale; two shapes side by side break the group. Solution: the odd control takes its neighbors' radius; if the pill is the brand's language, every control in the group becomes a pill | — |
| An inner corner rounder than its frame allows: a surface inset 12px or less from a rounded frame, whose radius is more than 4px above the frame's radius minus the gap (a 16px image 6px inside a 16px card) (`nestedRadius`) | Corners that don't follow each other leave an uneven gap at the corner, the tell of two components dropped one into the other. Solution: inner radius = outer radius − gap (16px card, 6px gap → 10px), or give the inner surface the room its radius needs | An inner surface flush with the frame and clipped by it |
| Thick colored side or left border on ordinary cards and list items; thick colored border on rounded cards; glassmorphism and glow borders as decoration | A colored stripe makes an ordinary card look like an alert; glass decorates instead of solving a layering problem | Blur that separates a fixed menu from content scrolling under it; a real status or warning |

## Q6 · Is the palette a default?

| Report | Why | Not when |
| --- | --- | --- |
| The AI palette: purple/indigo, saturated electric blue near indigo, bright cyan on dark, muted amber, dark mode with glowing accents | Familiar AI defaults chosen instead of a palette built around the product | The color belongs to the brand or design system. Cream or beige paper alone is not this pattern: it counts only inside the full magazine costume (Q1) |
| Gradients as atmosphere: card surfaces that are gradients or tints of their own accent, a glow on top of a near-black page | Every surface becomes mood and none is a flat color | — |
| Stock semantic palette and one-hue status boxes: border, text and background in one hue, the background a see-through version (-50 bg, -600 text). Includes decorative diff or terminal blocks on a marketing page with red text on red and green on green | The framework's stock output, identical every time | The colors come from the brand's own palette |
| Generic charts: default chart-library colors and layout | Generic charts are a first-generation failure on dashboards | The chart colors come from the brand's own palette |

## Q7 · Do components respond?

| Report | Why | Not when |
| --- | --- | --- |
| Decorative motion: blinking cursor on static text, pulsing dot with nothing changing, bounce or elastic easing on routine actions, the springy hover (every card, button and image scales and lifts, `hover:scale-105` + `transition-all`) | Motion should signal activity that matters; a cursor on static copy makes it look editable | A cursor where people type; a status that changes; a logo strip that scrolls to make a short list feel fuller; entrance animations as sections scroll in (a motion decision) |
| Content that stays invisible after the whole page has been scrolled (blank areas in the full-page screenshot) | People never see it | Content that appears as the page scrolls is an entrance animation, a motion decision: don't report it. When unsure whether the blank area is a capture artifact, list it under "Not verified" instead |

## Q8 · Which readability floors break?

| Report | Why | Not when |
| --- | --- | --- |
| Body text under ~16px; nav, links and controls too small to read without zooming | Small text makes reading a chore | — |
| Targets under 24×24px whose 24px circle touches another target (`smallTarget`); WCAG 2.5.8 | A small target beside another one gets the wrong tap | Links inside a sentence; small targets with enough space around them (the key already applies this) |
| Body line height far from ~1.5×; line length far outside 65–75 characters (`lineLength`: below ~40 or above ~90 characters is always reported) | Packed lines are hard to follow; long lines lose the start of the next, short ones break the sentence every few words | — |
| Skipped heading levels (h2 straight to h4); justified body text | Heading levels drive screen-reader navigation; justified text leaves gaps | — |
| JS errors on load (*rendered*); images under near-opaque overlays, broken image sources, jagged masks | Errors can break controls or hide content; a hidden image contributes nothing | — |
