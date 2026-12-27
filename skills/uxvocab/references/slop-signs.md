# Signs of a generic, AI-made interface

Use this list when a user says a page looks generic or AI-made: find which signs they mean, and change those. Apart from text that is hard to read, none of these is a fault, and many people like them. In two blind tests, pages with fewer of these signs were not preferred.

| Sign | Do this instead | Terms |
|---|---|---|
| Violet or indigo gradient in the hero, buttons or headings | Choose an accent from the brand or subject; use flat colour. | `color-scheme` |
| Headline text filled with a gradient | Use one solid text colour; get emphasis from size and weight. | `color-scheme` |
| One default font (Inter, system-ui) for everything | Choose a typeface that suits the subject, or keep the default on purpose and say so. | `type-scale`, `swiss-style` |
| Many unrelated text sizes | Define 5 to 7 sizes and use only those. | `type-scale` |
| Paragraphs as wide as the screen | Limit reading text to about 60 to 70 characters per line. | `line-length` |
| Pale grey text on white | Reach at least 4.5:1 for normal text and 3:1 for large text. | `color-contrast` |
| Almost every text block centred | Align multi-line text to the start edge. | `typographic-alignment`, `grid-system` |
| A row of three identical cards (icon, title, one sentence) | Vary layout by importance, or use a list, a table or one strong example. | `grid-system`, `visual-hierarchy` |
| The same large corner radius and soft shadow on everything | Set radius and shadow by role; most blocks need neither. | `design-system`, `flat-design` |
| Odd gaps that follow no scale | Take every gap from one scale, in multiples of 4 px. | `design-token`, `grid-system` |
| Frosted glass on many blocks | Keep it for at most two floating layers. | `glassmorphism` |
| Every section fades in while scrolling | Show content at once; animate one meaningful moment and respect reduced motion. | `reduced-motion` |
| Emoji used as interface icons | Use one icon set, or no icons. | `design-system` |
| Lorem ipsum, gaps in brackets, invented figures or testimonials | Write the page as if it were live. List sample details and missing facts in your reply, not on the page. | `filler-text` |
| Stock photos or abstract 3D shapes instead of the real product | Use real images, or draw the subject. No empty image slots. | `stock-photography` |
| Small uppercase labels without letter spacing | Add a little letter spacing, or use sentence case. | `letter-spacing` |
| A heading whose last line is a single word | Use text-wrap: balance and check several widths. | `widows-orphans` |
| Default hero: small label, big headline, two buttons | Open with what is specific here: the product, a price, a photo or the main task. | `visual-hierarchy` |
| A small subtitle under every heading | Delete it. Make the heading say it, and put instructions next to the control they explain. | `filler-text` |

## Broken in any style

Always fix these.

| Fault | Do this instead | Terms |
|---|---|---|
| Text cut off by its box or by the edge of the screen | Let the box grow or the text wrap. Set a minimum size instead of a fixed height or width. | `responsive-design` |
| Text partly hidden behind something else | Give the text its own space, or move or layer the thing in front of it. | `whitespace` |
