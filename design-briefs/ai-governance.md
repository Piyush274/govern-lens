# Design brief: AI governance web app

**Goal:** register an AI system and see what needs attention, for a reviewer or compliance owner doing a careful, unhurried task on a desktop.

## References

| Design | Source | Link | What to learn from it |
|---|---|---|---|
| AI Governance Dashboard, reverseBits | Dribbble | https://dribbble.com/shots/27787131-AI-Governance-Dashboard-Enterprise-Risk-Compliance-UI | A row of plain counts first, then one chart, then recommendations |
| AI Agent Governance Dashboard | Dribbble (search thumbnail) | https://dribbble.com/shots/27883400-AI-Agent-Governance-Dashboard-SaaS-Web-App | Narrow navigation and a main table |
| Risk Management Dashboard, Cyber Security | Behance (thumbnail) | https://www.behance.net/gallery/246011903/Risk-Management-Dashboard-Cyber-Security | Likelihood shown as a small grid of coloured cells |
| Quadro, risk monitoring case study | Behance (thumbnail) | https://www.behance.net/gallery/259458739/Quadro-Monitoraggio-dei-rischi-UXUI-case-study | The most urgent item gets its own panel |
| Cloaked home | 21st | https://21st.dev/ref/live-screen-cloaked/b44322e0ffa77f3b | One large risk word beside a short list of action items |
| Asana project list | 21st | https://21st.dev/ref/live-screen-asana/dfaa3f0d36402692 | Status as a labelled chip inside table rows |

## Patterns seen

- Good ones: light background, thin borders, counts above a table, colour reserved for status.
- Common faults: many decorative charts, tiny grey text, dark neon "command centre" styling that makes risk look like a game.

## Direction

- **Idea:** every system carries a four-part coverage strip (bias, privacy, transparency, security), so gaps in an assessment are visible at a glance.
- **Colours:** background `#F8FAFC`, card `#FFFFFF`, text `#1E293B`, muted text `#475569`, primary `#1D4ED8`, border `#E2E8F0`. Low green `#166534`, Medium amber `#92400E`, High red `#B91C1C`, each on a pale tint. Orange accent from the generated system is dropped so it is not mistaken for a risk level.
- **Type:** Plus Jakarta Sans for headings and body.
- **Layout:** left sidebar, counts strip, "needs attention" list, systems table, detail page with tabs.
- **Signature detail:** the coverage strip, with a letter or icon in each cell so it does not rely on colour.
- **Mobile:** sidebar becomes a top bar; table rows become cards; primary action stays at the top.

## Not used

- Awwwards: the connection closed without sending a page.
- Land-book: search opened, but results for "compliance" are marketing pages, not app screens.
- Mobbin: not opened; 21st covered app screens.
- Layers: opened, but the results were finance dashboards, not useful here.
- Dribbble and Behance entries marked "thumbnail" were judged from search thumbnails only.
