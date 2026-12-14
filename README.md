# faysal-zx.github.io

Portfolio of **Mohaiminul Islam Faysal**, Lead Software Developer & IT Executive at MISB.

**Live:** https://faysal-zx.github.io/

## How it is built

Plain HTML, CSS and JavaScript. No frameworks, no build step, no third-party requests.

- **Scene.** 3,600 instanced boxes in raw WebGL 2, with planar stencil shadows. The same boxes form a warehouse, ERP modules, a database, balanced volumes, API traffic and server racks as the visitor scrolls.
- **Swarm.** Cursors with spring physics that carry headings into place and work around the scene.
- **Transaction model.** An order followed from request to ledger, with commit and rollback paths.
- **Capacity model.** An M/M/c queue (Erlang C) that recalculates response time, utilization and throughput as the workload changes.
- **Themes.** Light and dark, stored per visitor. Visitors who prefer reduced motion get a static page, and the content works without WebGL or JavaScript.

| Path | Contents |
| --- | --- |
| `index.html` | Content and diagrams |
| `assets/css/site.css` | Layout, themes, motion |
| `assets/js/scene.js` | WebGL scene |
| `assets/js/main.js` | Swarm, transaction and capacity models, controls |
| `assets/fonts/` | Mona Sans and JetBrains Mono, SIL Open Font License |
| `my-portfolio/` | Redirect from the previous address |

Run locally with `python3 -m http.server 8000`.
