# Ben Abrahami

[View the portfolio](https://benwolf21.github.io/) · [Support case studies](https://github.com/benwolf21/technical-support-portfolio)

GitHub Pages serves the HTML, CSS and interactive JavaScript examples. The walkthrough uses fictional bakery orders, synthetic narration, captions and a plain-text transcript. The portfolio and supporting examples were prepared with Codex. The bakery application’s [credits](https://github.com/benwolf21/bakery-orders/blob/main/CREDITS.md) cover the menu illustrations.

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this folder to preview the site locally.

## Jump to a moment in the walkthrough

[See the baker’s screen at 00:35](https://benwolf21.github.io/?at=35.791#tour) or [voir le passage au français à 00:48](https://benwolf21.github.io/fr.html?at=48.291#tour). Each [transcript](https://benwolf21.github.io/transcript.html#en) link opens a paused video at the exact caption start. The language switch keeps the selected chapter.

The [Chrome test](qa/chapters.mjs) checks all five chapters in each language at 320 and 1280 pixels. With the preview server above running and Chrome and playwright-core available, run `TOUR_URL=http://127.0.0.1:8080/ node --test qa/chapters.mjs`.

## Do the examples give the right answers?

[![Portfolio checks](https://github.com/benwolf21/benwolf21.github.io/actions/workflows/tour.yml/badge.svg)](https://github.com/benwolf21/benwolf21.github.io/actions/workflows/tour.yml)

The [comparison test](qa/verify.py) runs the same JavaScript that powers the exercises. It checks the results against a separate set of Python and SQL examples using fictional data.

| Try it | What the test checks |
| --- | --- |
| [Find a missing request](https://benwolf21.github.io/pagination/) | Does the website show exactly what the local server returned on each page, including the skipped request? |
| [Prioritize replies](https://benwolf21.github.io/queue/) | Do the order, time remaining and warning match the database for both times and every combination of replies? |
| [Keep a promise](https://benwolf21.github.io/queue/) | Simulate a reply to T-41. Compare the promised update with the 10:15 deadline. The browser and [SQL review](https://github.com/benwolf21/technical-support-portfolio/blob/main/sql/promises.sql) must agree across both shifts, five review times and six possible update histories. |
| [Check an import](https://benwolf21.github.io/imports/) | Do all 2,058 ticket findings match the approved recipients across 686 possible assignments? |
| [Review adoption](https://benwolf21.github.io/adoption/) | Do both teams’ counts agree for the published example and all 256 ways four people can use the tool over two weeks? |

With Git, Python 3.9+ and Node.js 22+ available, start in an empty directory. The two repositories sit side by side. The support version below matches the one used in GitHub Actions.

```sh
git clone --depth 1 https://github.com/benwolf21/benwolf21.github.io.git site
git clone https://github.com/benwolf21/technical-support-portfolio.git
git -C technical-support-portfolio checkout --detach 9c1bb09d41d732e249c3de8b3583a58a39900600
python3 -B -S site/qa/verify.py
```

After checkout the comparison runs locally. It briefly starts an HTTP server on the loopback address. No sign-in or third-party Python packages are required. A difference stops the check with the scenario that failed. The separate browser tests below cover what a visitor sees and downloads.

## Why did a failed restore lead to a premature recommendation?

[Open the exercise](https://benwolf21.github.io/pilot/#en-3) and expand **QA replay** below the trial. The middle step shows the defect. The replay models the [original field update](https://github.com/benwolf21/benwolf21.github.io/blob/483ad101603938a7dabf59d9fd225e3ccc81890f/pilot/pilot.mjs#L189) alongside the [fix](https://github.com/benwolf21/benwolf21.github.io/pull/59/files). It leaves your own answers and downloads untouched.

1. Choose **Ask the shift lead to review expansion** and mark all three checks verified.
2. Mark the restore as failed, then verify just that restore. The previous version immediately recommended a supervised shift. The fixed version waits for fresh order and routing checks.
3. Switch to French and download the note. Look for **À refaire** twice. Verify both items again. Only then should the note propose one supervised shift.

This bug affected the fictional training exercise. The [browser regression](qa/browser.mjs) checks both languages. With Chrome and playwright-core already available, run `node --test --test-name-pattern='^Pilot:' qa/browser.mjs`. The calculation tests run with Node alone via `node --test tests/pilot.test.mjs`.

## Why did the browser accept a rate the Mac app refused?

Open [Work Hours](https://benwolf21.github.io/shifts/) and choose **Why did a correct-looking rate fail?** Then try the copied rate. The amount looks like `25.50`. A hidden byte order mark (U+FEFF) precedes the first digit. The browser used to remove it automatically and show $131. The [Swift parser](https://github.com/benwolf21/work-hours/blob/9c4d77c353196e7c2aff828eae6b6f87e19872d4/Standalone/Model/HourlyRate.swift) rejected the same entry.

Switch to French. The total should remain on hold. Select the whole amount, type `25,50` and check it again. Market should show $51, Café $80 and the total $131. The two shifts should still cover six hours.

The [comparison](qa/rates.mjs) compiles only the rate parser in a temporary directory. It checks 450 inputs, including commas, periods, spaces and amounts near the precision limit. It compares three outcomes — invalid format, valid amount different from the example, or the confirmed rate. It never opens the app or reads saved shifts.

With Node.js 22 and Swift available on a Mac, run these commands from the site checkout with the Work Hours repository alongside it.

```sh
git clone https://github.com/benwolf21/work-hours.git ../work-hours
git -C ../work-hours checkout --detach 9c4d77c353196e7c2aff828eae6b6f87e19872d4
node qa/rates.mjs
```

The browser exercise has extra limits. It holds entries over 18 characters and rejects invisible formatting marks even where a platform might ignore them. Only the fictional manager’s confirmed rate unlocks the example. The Mac app allows other valid rates.

## Can an exported handoff contradict the screen?

The [Playwright checks](qa/browser.mjs) start with a supervised shift recommendation, download the handoff, then simulate a failed restore. After switching to French, the next file must lead with the same stop decision as the screen. The test reads the downloaded text and checks the failed item. It also restarts the exercise to confirm that the previous results have cleared.

| Scenario | Browser check |
| --- | --- |
| [Shift queue](https://benwolf21.github.io/queue/) | Compare 10:00 and 10:01 UTC, inspect same-second replies and undo a simulated reply after switching languages. |
| [Support desk](https://benwolf21.github.io/counter/#en-4) | At 375 px, try a wrong answer, correct it with the keyboard, switch languages, download the case notes and navigate back. |
| [Work Hours](https://benwolf21.github.io/shifts/) | Check `1,000` and `25.49` first. Both must leave the total on hold. Try `25,50`, switch languages and verify two shifts, six hours and $131. Editing the rate must hide the old total immediately. |
| [Shift review](https://benwolf21.github.io/pilot/#en-3) | At 1280 px, compare the two downloads before and after a failed recovery. |
| [Contact import](https://benwolf21.github.io/imports/#fr) | At 320 px, compare the CSV before and after a swap, switch languages, correct the assignments and reset. |

The [import review](https://benwolf21.github.io/imports/) keeps one row per original ticket in the download. A blank recipient with `export_rows=0` flags a missing destination. Names separated by `|` indicate multiple recipients. A single match can still be wrong. Compare the `ticket`, `export_rows` and `finding` columns with the [SQL exercise](https://github.com/benwolf21/technical-support-portfolio/blob/main/implementation/ticket-import.md). Switching languages preserves the contact IDs so the exports can be compared directly.

[Inspect five receipts for four requests](https://benwolf21.github.io/pagination/?case=cross). Compare the [shift report](https://github.com/benwolf21/technical-support-portfolio/blob/main/pagination/example-handoff.csv) with the two highlighted requests. Both North and South received 44. Switch to **South got #44 twice**. The total stays at five, but only one team needs to check for duplicate work. Neither case allows an automatic resend of 43.

In [the missing request exercise](https://benwolf21.github.io/pagination/), open the question about sending #43 twice. Try **Went to North**. All five requests arrived, but one went to the wrong team. Switch to **Still waiting** and run the check twice. The second attempt leaves the five receipts unchanged. The comparison above checks the displayed delivery data against the [local recovery exercise](https://github.com/benwolf21/technical-support-portfolio/tree/main/pagination#can-the-next-shift-recover-just-the-missing-request) in eight situations. Try **Ana is taking #43** twice. The first check waits for her to save. The second confirms who took the request while the missing receipt still needs investigation.

Compare [a request restored by the desk](https://benwolf21.github.io/pagination/?case=waiting) with [a late delivery](https://benwolf21.github.io/pagination/?case=late). Run each check twice and download the shift notes. Both end with five receipts. Only the first history should show that the desk sent a copy. A receipt cannot tell you whether anyone replied. The [browser test](pagination/browser.mjs) compares each downloaded history and next step with the screen across both languages.

To repeat just the import comparison after the setup above, run `python3 qa/import_parity.py` from the site repository.

Choose **Try two blank accounts**. Ticket A and North both contain two spaces. Matching the two blanks could send a ticket to the wrong person. Restore the approved account on ticket A and check the result. North still needs a number. Choose `001` for North and confirm that all three tickets have the right recipient. [See the Convert Flower fix](https://github.com/benwolf21/convert-flower/pull/21).

Open **Reproduce with Convert Flower** to download both files at each step. With the [current Convert Flower CLI](https://github.com/benwolf21/convert-flower/blob/main/docs/reconcile.md) on your PATH, run `python3 qa/import_parity.py --with-cli`. Each of three contacts has seven possible values. Ticket A can have a confirmed ID or a blank. Only one of the 686 combinations should pass. SQL distinguishes a missing ticket ID from a missing contact. The command reports both as missing matches.

Choose **Try a spreadsheet error**. The staged file contains `1` for North, while ticket A still expects `001`. Check the approved directory before changing the ID. A short number could be a different account in another system. Save both files again and check that only the staged contact file changed.

From the repository root, run the logic and content checks with Node.js 22 or newer.

```sh
node --test tests/counter.test.mjs tests/pilot.test.mjs tests/tour.test.mjs \
  qa/import-download.test.mjs adoption/review.test.mjs pagination/replay.test.mjs
```

For the optional browser checks, use a machine with Google Chrome and the `playwright-core` package available to Node.js.

```sh
node --test counter/browser.mjs qa/browser.mjs adoption/browser.mjs pagination/browser.mjs
```

The browser suite serves files from the checkout through Playwright request interception. It blocks unexpected page requests and uses a fresh browser context for each fictional case. No running server or account is required.

### Reproduce the payment comparison

[Try Cancel and Cash](https://benwolf21.github.io/payment/) on the same fictional $6 order. The browser shows saved results, with a calculated balance assuming each request succeeded. No live orders or payment services are involved.

With a full [Bakery Orders checkout](https://github.com/benwolf21/bakery-orders) alongside this repository, run `node qa/capture-payment.mjs ../bakery-orders`. It runs the order card and menu handlers from two pinned commits with a recording stand-in for the server. It compares all 16 combinations of revision, language and choice with the published examples. The [separate database exercise](https://github.com/benwolf21/technical-support-portfolio/blob/main/troubleshooting/cancel-payment.md) explains how to review past entries without modifying them.
