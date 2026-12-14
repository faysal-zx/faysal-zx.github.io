# faysal-zx.github.io

The portfolio of **Mohaiminul Islam Faysal**, Lead Software Developer & IT Executive at MISB. ERP systems, and everything under them: databases, APIs, servers and the path every number takes.

**Live:** https://faysal-zx.github.io/

## What is on the page

- A stack of four layers (screens, APIs, database, servers) with one order travelling through it.
- *What happens after someone taps Save*: an order followed step by step, including one that fails and is rolled back.
- *Same answer, fewer rows read*: the same question answered by a full read, an index and stored totals.
- Work, the rules I follow on live systems, and experience.

The page is written section by section as you scroll, like a database transaction: `BEGIN`, `INSERT`, `COMMIT`. Visitors who prefer reduced motion get the finished page at once.

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | All text and drawings |
| `assets/css/site.css` | Layout, colours, animation |
| `assets/js/main.js` | Page build, order trace, module map, row counter |
| `assets/fonts/` | Archivo and Spline Sans Mono, both under the SIL Open Font License |
| `my-portfolio/` | Sends visitors from the old address to the new one |

Plain HTML, CSS and JavaScript. There is no build step and no library. To run it locally:

```
python3 -m http.server 8000
```
