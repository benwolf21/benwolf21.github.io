# Ben Abrahami

[View the portfolio](https://benwolf21.github.io/) · [Support case studies](https://github.com/benwolf21/technical-support-portfolio)

Static HTML and CSS served by GitHub Pages. The walkthrough uses fictional bakery orders, synthetic narration, captions and a plain-text transcript. The portfolio and supporting examples were prepared with Codex. The bakery application’s [credits](https://github.com/benwolf21/bakery-orders/blob/main/CREDITS.md) cover the menu illustrations.

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this folder to preview the site locally.

## Can an exported handoff contradict the screen?

The [Playwright checks](qa/browser.mjs) start with a supervised shift recommendation, download the handoff, then simulate a failed restore. After switching to French, the next file must lead with the same stop decision as the screen. The test reads the downloaded text and checks the failed item. It also restarts the exercise to confirm that the previous results have cleared.

| Scenario | Browser check |
| --- | --- |
| [Support desk](https://benwolf21.github.io/counter/#en-4) | At 375 px, try a wrong answer, correct it with the keyboard, switch languages, download the case notes and navigate back. |
| [Shift review](https://benwolf21.github.io/pilot/#en-3) | At 1280 px, compare the two downloads before and after a failed recovery. |
| [Contact import](https://benwolf21.github.io/imports/#fr) | At 320 px, distinguish missing contacts from swapped assignments, correct them and reset. |

From the repository root, run the logic and content checks with Node.js 22 or newer.

```sh
node --test tests/counter.test.mjs tests/pilot.test.mjs tests/tour.test.mjs
```

For the optional browser checks, use a machine with Google Chrome and the `playwright-core` package available to Node.js.

```sh
node --test qa/browser.mjs
```

The browser suite serves files from the checkout through Playwright request interception. It blocks unexpected page requests and uses a fresh browser context for each fictional case. No running server or account is required.
