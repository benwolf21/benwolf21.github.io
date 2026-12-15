"""Compare the site's fictional cases with the independent support repository."""
import argparse
from contextlib import closing
from itertools import product
import json
from pathlib import Path
import runpy
import subprocess
import sys

import import_parity

SITE = Path(__file__).resolve().parents[1]
SUPPORT = SITE.parent / "technical-support-portfolio"


def queue_cases():
    module = runpy.run_path(str(SUPPORT / "implementation/queue_review.py"))
    events, utc = module["EVENTS"], module["utc"]
    tickets = sorted({row[0] for row in events})
    for minute in (600, 601):
        now = utc("00:00") + minute * 60
        for mask in range(1 << len(tickets)):
            handled = [ticket for i, ticket in enumerate(tickets) if mask & (1 << i)]
            replies = [(ticket, 100, now, "public_reply") for ticket in handled]
            pending = module["review"](events + replies, now)
            expected = [[ticket, (start - utc("00:00")) // 60, remaining // 60, state]
                        for ticket, _, start, remaining, state in pending]
            # The SQL report omits answered tickets. The site keeps them at the end.
            answered = set(tickets) - {row[0] for row in pending}
            expected.extend([ticket, None, None, "answered"] for ticket in sorted(answered))
            yield dict(minute=minute, handled=handled, expected=expected)


def promise_cases():
    # The reference script imports its sibling queue_review module.
    sys.path.insert(0, str(SUPPORT / "implementation"))
    try:
        module = runpy.run_path(str(SUPPORT / "implementation/promises.py"))
    finally:
        sys.path.pop(0)
    midnight = module["utc"]("00:00")
    for shift, now, reply in product((600, 601), range(614, 619), [None, *range(614, 619)]):
        events = [("T-41", 5, midnight + 60 * shift, "public_reply"),
                  ("T-41", 6, midnight + 60 * 608, "internal")]
        links = []
        if reply is not None:
            events.append(("T-41", 7, midnight + 60 * reply, "public_reply"))
            links.append(("T-41", 5, 7))
        promises = [("T-41", 5, midnight + 60 * 615)]
        [row] = module["followups"](events, promises, links, midnight + 60 * now)
        visible = None if row[3] is None else (row[3] - midnight) // 60
        yield dict(shift=shift, now=now, reply=reply, visible=visible, state=row[4])


def accounts():
    module = runpy.run_path(str(SUPPORT / "adoption/review.py"))
    roster, review = module["ROSTER"], module["review"]
    members, teams = review(roster, module["example"]())
    cases = [dict(input=members, summaries=teams, label="published fixture")]
    # Cycle North through every attendance pattern. Keep South active as a
    # control so a calculation that mixes the two teams will fail.
    for flags in product(range(4), repeat=4):
        events = []
        for (seat, _), flag in zip(roster, flags + (1, 2, 3, 0)):
            for week in (0, 1):
                if flag & (1 << week):
                    time = module["START"] + week * module["WEEK"]
                    events.append((seat + str(week), seat, "completed", time))
        rows, totals = review(roster, events)
        cases.append(dict(input=rows, summaries=totals, label=str(flags)))
    return members, cases


def recovery_cases():
    sys.path.insert(0, str(SUPPORT / "pagination"))
    try:
        module = runpy.run_path(str(SUPPORT / "pagination/recovery.py"))
    finally:
        sys.path.pop(0)
    trace, _ = module["replay"](False)
    changes = {
        "waiting": "",
        "late": "INSERT INTO receipts VALUES (43, 'South')",
        "wrong": "INSERT INTO receipts VALUES (43, 'North')",
        "owned": "UPDATE current_state SET owner='Ana' WHERE ticket=43",
        "cross": "INSERT INTO receipts VALUES (44, 'North')",
        "repeat": "INSERT INTO receipts VALUES (44, 'South')",
        "saving": "UPDATE current_state SET owner='Ana' WHERE ticket=43",
        "closed": "UPDATE current_state SET open=0 WHERE ticket=43",
    }
    for situation, sql in changes.items():
        with closing(module["destination"](trace)) as db:
            if situation == "saving":
                db.execute(sql)
            else:
                db.executescript(sql)
            for attempts in range(3):
                if situation == "saving" and attempts == 2:
                    if not db.in_transaction:
                        raise AssertionError("Recovery interrupted the assignment")
                    db.commit()
                result = module["recover"](db, 43) if attempts else None
                receipts = db.execute("SELECT * FROM receipts ORDER BY ticket, team").fetchall()
                yield dict(situation=situation, attempts=attempts, result=result, receipts=receipts,
                           audit=module["delivery_audit"](db))


def export_cases():
    replay = runpy.run_path(str(SUPPORT / "pagination/replay.py"))["replay"]
    for closed, frozen in product((41, None), (True, False)):
        trace, issues = replay(frozen, change="close" if closed else "none")
        if any(issue != "missing" for _, issue, _ in issues):
            raise SystemExit(f"Unexpected reconciliation result: {issues}")
        yield dict(closed=closed, frozen=frozen, trace=trace, missing=[row[0] for row in issues])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--with-cli", action="store_true", help="also check the Convert Flower downloads")
    options = parser.parse_args()
    if not (SUPPORT / "adoption/review.py").is_file():
        parser.error("Place technical-support-portfolio beside the site checkout. See README.md.")
    roster, cases = accounts()
    reference = dict(recovery=list(recovery_cases()), promises=list(promise_cases()), queue=list(queue_cases()), roster=roster, accounts=cases, exports=list(export_cases()))
    subprocess.run(["node", "qa/reference-check.mjs"], cwd=SITE, input=json.dumps(reference),
                   text=True, check=True, timeout=30)
    import_parity.check(options.with_cli)
