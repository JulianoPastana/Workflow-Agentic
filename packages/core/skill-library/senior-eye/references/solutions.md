# Solutions per pattern

The `Solution:` line of each finding comes from here. Fit every value to the page's own type scale, spacing scale, colors and components, and check it against the five rules in SKILL.md (solve the function, use the page's own system, never another pattern, design units, or "needs human direction"). A pattern with no row here gets "needs human direction" and the questions a designer must answer.

## Q1 · Structure

| Pattern | Solution |
| --- | --- |
| Dashboard that is only a sidebar plus a content area (rule 1) | Needs human direction. Questions: What is the main task on this screen? What must stay visible at all times, and what is only context? Does the sidebar organize by task or by module? |
| KPIs, charts and banners without a shared grid (rule 2) | Put every block on one column grid: the page's own, or 12 columns when there is none. Each block spans a whole number of columns, and blocks in the same row share one top line. |
| Card out of rhythm with its row | Every card in the row keeps the same slots in the same place: the title starts at one height in all of them, and the action sits on one bottom line. A card without an icon keeps the icon's space or gets a real one; a card with a different role gets a different size, not a shifted title. |
| Spacing that does not show what belongs together (rule 3) | Three distances, always increasing: label to title ~8px, title to text ~16px, intro to content 24px or more, and far more between sections than inside them. A title sits closer to its own content than to the block before it. Every value on the 4px scale. |
| Corner action button off the frame's alignment (rule 4) | Align the button's top to the frame's top padding and its right edge to the right padding, or its center to the center line of the title or icon on the left. |
| Identical icon-heading-text cards, bento cells sized before their content | Group related ideas and give the most important one more room. Each card's size comes from its content, not from a repeated mold. |
| Hero metric strip (huge number, small label) | Keep only a number that explains the product, with its context (compared to what, over what time). The others become text. |
| Stock hero | Needs human direction. Questions: What is the one thing a visitor must understand in 5 seconds? What proves it: the product, a number, a customer? One action or two, and why? |

## Q2 · Background and imagery

| Pattern | Solution |
| --- | --- |
| Grid, brand wash or blurred radial background (rule 5) | A flat surface in one of the page's own colors until a designer directs the background. Keep grid lines only where they help a task: a map, a canvas, a measurement. Mark it "needs human direction". |
| Illustrations, stripes and placeholders (rule 6) | Put the real material in (a photo, a product screenshot, the real name and quote) or remove the slot. Never replace it with another generic illustration. |

## Q3 · Type

| Pattern | Solution |
| --- | --- |
| Italic part in a headline (rule 7) | The part returns to the style of the rest of the headline. If it needs emphasis, a solid color from the palette or a heavier weight carries it. |
| Flat gradient text (rule 7) | The part takes one solid color from the palette; the emphasis stays. |
| Large text with a small one beside it (rule 8) | The small label moves to its own line, under the large text, at the size of the page's supporting text, in normal case. |
| Price set large with a small unit (rule 8, not a finding) | Needs human direction: a place to amplify the design. Questions: Is the payment one-time or recurring, and which of the two should the eye catch first? What should the price feel like next to the offer? |
| Letter-spacing off (rule 9) | Body and labels at 0. Headlines: -0.01em at 24px, -0.02em at 32px, -0.03em from 48px. |
| Default font with no product reason | Keep the brand's font when there is one. Otherwise choose by the product's character and by reading, at most 2 families (3 at the limit). |
| Flat hierarchy | A type scale with a ratio of ~1.2 over 16px in whole steps (12/16/18/24/32…). The page title at least 1.75× the opening text, and heavier. |
| Hero headline filling the first screen | Shorten the headline or reduce its size until the buttons show in the first screen. |
| Icon box executed carelessly | Center the icon on the first line of its text and set the radius in proportion to the box size. The box itself stays. |
| Small text in bold | Medium (500) at most up to 24px; the hierarchy comes from size, color and space. Bold only above 24px, and even there medium or semibold reads better. |

## Q4 · Small texts, numbers, dots and badges

| Pattern | Solution |
| --- | --- |
| Uppercase label on a title or frame corner (rule 10) | Remove it when it repeats the title. When it says something useful, move those words into the title or the supporting text, in normal case. Its job of marking where a section starts passes to spacing: clearly more space between sections than inside them. |
| Uppercase text elsewhere | Normal case at the same size; emphasis, when needed, by weight. |
| 0-prefixed ordinal (rule 11) | No real order: remove the numbers. Real order: 1, 2, 3 or "Week 1", with no zero. |
| Numbers on items whose order nobody follows (rule 11) | Remove the number and leave the text. An icon only when it says the item's type; never an icon just to fill the number's place. |
| Decorative dot before text (rule 12) | Text alone, or an icon from the page's own set when it carries meaning. |
| Badge with no real status (rule 13) | Keep badges only for real status (version, stock, plan, live state). The rest becomes plain text inside the block's hierarchy. |
| Pill above the main headline | Move the useful information into the headline or the supporting text. |
| Helper text under a button | Keep it only when it completes the action (what happens after the click); otherwise remove it. |
| Emoji as icons | Icons from the set the page already uses, all with the same stroke. |
| Decorative strike or highlighter | Show the contrast through layout: two columns with clear titles ("before" / "after"), with no strike over the text. |

## Q5 · Strokes, shadows, glows and radius

| Pattern | Solution |
| --- | --- |
| 1px stroke on almost everything (rule 14) | One depth system per surface: either the background color separates the card or a soft layered shadow does, never both. Borders only where they truly separate: form fields, table rows, dividers. |
| Dividers with no breathing room, or everywhere | Separate groups by spacing first. A divider only where space is not enough (dense lists), with the same space above and below it. |
| Glow under the button or card (rule 15) | No glow. If the button or card needs depth, the system's neutral shadow. Its emphasis comes from the fill color, contrast and position. |
| Shadow that turns heavy on hover | Keep the resting shadow on hover and change the background or the title color instead; if the card must lift, the shadow grows by one step of the system, not to a floating 15px blur. |
| Hard offset shadow | Remove it, unless the whole style is deliberately neobrutalist. |
| Shadow on a panel that covers nothing | Remove the shadow and separate the panel by its background tone (one step from the page background) and the space around it. |
| Hairline border plus wide shadow | Keep one of the two. |
| Radius that ignores size | Radius in proportion to the element. Inner radius = outer radius − inner padding. Full pills only on small elements. |
| Pill next to a small-radius control | The odd control takes its neighbors' radius (the selector at the buttons' 8px). If the pill is the brand's language, every control in the group becomes a pill. |
| Inner corner rounder than its frame | Inner radius = outer radius − gap (16px card, 6px gap → 10px). Or give the inner surface the gap its radius needs. |
| Skeleton placeholder | Needs human direction: the real content (image, chart, list) or the section leaves until it exists. |
| Colored side stripe on a card | Remove it when there is no status or warning. |

## Q6 · Palette

| Pattern | Solution |
| --- | --- |
| AI palette | Build the palette from the product's identity. When the brand has colors, use them. |
| Gradients as atmosphere | One material decision (one paper tone, one accent) and flat surfaces. |
| One-hue status box | A neutral surface; the status color only on the icon or the label. |
| Generic chart | Chart colors from the page's palette scale, with the accent only on the series that matters. |

## Q7 · Interaction and motion

| Pattern | Solution |
| --- | --- |
| Opens or closes with no transition (rule 16) | 150–250ms, opacity plus scale from 0.95 to 1, growing from the trigger's side, with ease-out. Closing 20–30% faster. |
| Tabs or views that swap with no transition (rule 16) | Keep the panels stacked in one place at the height of the tallest, and cross them: the leaving one fades and blurs (8–10px) while the entering one does the reverse, 220–380ms, ease-out; for tabs add a 40px slide in the direction of the navigation and an underline that slides to the new tab (250ms). Fixed elements only fade. Never hide the old panel before the new one is visible. |
| No hover (rule 17) | A hover on every clickable element: a color or background change in 100–150ms, only on devices with a pointer. |
| Hover made only of a stroke, or a border kept on hover (rule 17) | On hover the border gives way to a background or color change; the hover never only adds or keeps the border. |
| Blinking cursor, pulsing dot | Still. Motion only where something actually changes. |
| Content that never appears after scrolling | Make sure the entrance animation always ends visible, also when the script is slow or the person scrolls fast. |
| Panel left with the system scrollbar | Hide the bar and keep the scroll (`scrollbar-width: none` plus `::-webkit-scrollbar { display: none }`), or a thin designed bar that appears on hover. When nothing shows the list continues, a soft fade at the bottom edge does. |

## Q8 · Readability

| Pattern | Solution |
| --- | --- |
| Low contrast (rule 18) | At least 4.5:1 for regular text and 3:1 for large text. Darken or lighten the same color, keeping its hue. |
| Small text | Body 16px, dense interface 14px, captions 13px, nothing under 12px. |
| Leading and line length | Body leading 1.5–1.6 and 45–75 characters per line (target ~65). |
