# Ben Abrahami

[View the portfolio](https://benwolf21.github.io/) · [Support case studies](https://github.com/benwolf21/technical-support-portfolio)

Static HTML and CSS served by GitHub Pages. The walkthrough uses fictional bakery orders, synthetic narration, captions and a plain-text transcript. The portfolio and supporting examples were prepared with Codex. The bakery application’s [credits](https://github.com/benwolf21/bakery-orders/blob/main/CREDITS.md) cover the menu illustrations.

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this folder to preview the site locally.

## Can an exported handoff contradict the screen?

The [Playwright checks](qa/browser.mjs) start with a supervised shift recommendation, download the handoff, then simulate a failed restore. After switching to French, the next file must lead with the same stop decision as the screen. The test reads the downloaded text and checks the failed item. It also restarts the exercise to confirm that the previous results have cleared.

| Scenario | Browser check |
| --- | --- |
| [Shift queue](https://benwolf21.github.io/queue/) | Compare 10:00 and 10:01 UTC, inspect same-second replies and undo a simulated reply after switching languages. |
| [Support desk](https://benwolf21.github.io/counter/#en-4) | At 375 px, try a wrong answer, correct it with the keyboard, switch languages, download the case notes and navigate back. |
| [Shift review](https://benwolf21.github.io/pilot/#en-3) | At 1280 px, compare the two downloads before and after a failed recovery. |
| [Contact import](https://benwolf21.github.io/imports/#fr) | At 320 px, compare the CSV before and after a swap, switch languages, correct the assignments and reset. |

The [import review](https://benwolf21.github.io/imports/) keeps one row per original ticket in the download. A blank recipient with `export_rows=0` flags a missing destination. Names separated by `|` indicate multiple recipients. A single match can still be wrong. Compare the `ticket`, `export_rows` and `finding` columns with the [SQL exercise](https://github.com/benwolf21/technical-support-portfolio/blob/main/implementation/ticket-import.md). Switching languages preserves the contact IDs so the exports can be compared directly.

To check all 81 ticket findings, place a checkout of [technical-support-portfolio](https://github.com/benwolf21/technical-support-portfolio) beside this repository. Run `python3 qa/import_parity.py` here with Node.js 22 or newer. The check compares the 27 possible exports against the recipient query in an in-memory SQLite database.

Open **Reproduce with Convert Flower** in the exercise to download the confirmed ticket list and the proposed contacts. The approved file stays fixed when assignments change. With the [current Convert Flower CLI](https://github.com/benwolf21/convert-flower/blob/main/docs/reconcile.md) on your PATH, run `python3 qa/import_parity.py --with-cli` to compare both files against SQL for all 27 scenarios. Only one should pass. Five contain swaps and 21 have missing or ambiguous matches.

From the repository root, run the logic and content checks with Node.js 22 or newer.

```sh
node --test tests/counter.test.mjs tests/pilot.test.mjs tests/tour.test.mjs
```

For the optional browser checks, use a machine with Google Chrome and the `playwright-core` package available to Node.js.

```sh
node --test qa/browser.mjs
```

The browser suite serves files from the checkout through Playwright request interception. It blocks unexpected page requests and uses a fresh browser context for each fictional case. No running server or account is required.
