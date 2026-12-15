"""Compare all 686 simulated downloads against the independent SQLite review."""
import argparse
import csv
from tempfile import TemporaryDirectory
import io
import itertools
import json
from pathlib import Path
import sqlite3
import subprocess
from contextlib import closing

ROOT = Path(__file__).resolve().parents[1]
QUERY = ROOT.parent / "technical-support-portfolio" / "sql" / "recipient-review.sql"
EXPORTS = """
import {stagedIDs as accounts,reviewCSV,ticketsCSV,stagedCSV} from './imports/reconcile.mjs'
for(const blank of [false,true])for(const a of accounts)for(const b of accounts)for(const c of accounts){
  const ids=[a,b,c]
  console.log(JSON.stringify([blank,ids,reviewCSV(ids,blank),ticketsCSV(blank),stagedCSV(ids)]))
}
"""


def check_cli(directory, tickets, contacts, expected):
    for name, contents in (("tickets.csv", tickets), ("contacts.csv", contacts)):
        (directory / name).write_bytes(contents.encode("utf-8"))
    result = subprocess.run([
        "convert-flower", "check-join", "tickets.csv", "contacts.csv", "--key", "account",
        "--expected-column", "expected", "--actual-column", "contact",
    ], cwd=directory, capture_output=True, text=True, timeout=15)
    report = json.loads(result.stdout)
    details = report.get("details", {})
    findings = ["missing" if row[2] == "missing_account" else row[2] for row in expected]
    codes = {"missing": "missing", "ambiguous": "multiple", "mismatched": "wrong_recipient"}
    for category, code in codes.items():
        positions = [i for i, finding in enumerate(findings, 1) if finding == code]
        if details.get(category) != len(positions) or details.get(category + "_examples") != positions:
            raise SystemExit(f"CLI disagrees with SQL for {category}: {expected}, {report}")
    verified = findings.count("matched")
    status = ("completed", 0) if verified == 3 else ("review", 1)
    if details.get("verified") != verified or (report["status"], result.returncode) != status:
        raise SystemExit(f"Unexpected CLI result for {expected}: {report}")


def check(with_cli=False):
    if not QUERY.is_file():
        raise SystemExit("Place technical-support-portfolio beside this checkout to run the SQL comparison.")
    query = QUERY.read_text(encoding="utf-8")
    output = subprocess.check_output(["node", "--input-type=module", "-e", EXPORTS], cwd=ROOT, text=True)
    accounts = ["001", "002", "003"]
    contacts = ["North", "East", "West"]
    remaining = set(itertools.product((False, True), itertools.product(accounts + ["1", "2", "3", "  "], repeat=3)))
    with TemporaryDirectory() as scratch, closing(sqlite3.connect(":memory:")) as db:
        db.executescript("""
            CREATE TABLE tickets(ticket TEXT, account TEXT);
            CREATE TABLE directory(account TEXT, contact TEXT);
            CREATE TABLE staged_contacts(account TEXT, contact TEXT);
        """)
        db.executemany("INSERT INTO directory VALUES (?,?)", zip(accounts, contacts))
        for line in output.splitlines():
            blank, ids, report, tickets, staged = json.loads(line)
            remaining.remove((blank, tuple(ids)))
            source = ["  ", "002", "003"] if blank else accounts
            source_rows = list(csv.reader(io.StringIO(tickets, newline=""), strict=True))
            if source_rows != [["ticket", "account", "expected"], *map(list, zip("ABC", source, contacts))]:
                raise SystemExit(f"Ticket identifiers changed: {source_rows}")
            db.execute("DELETE FROM tickets")
            db.executemany("INSERT INTO tickets VALUES (?,?)", zip("ABC", source))
            staged_rows = list(csv.reader(io.StringIO(staged, newline=""), strict=True))
            if staged_rows != [["account", "contact"], *map(list, zip(ids, contacts))]:
                raise SystemExit(f"Staged contact identifiers changed: {ids}")
            db.execute("DELETE FROM staged_contacts")
            db.executemany("INSERT INTO staged_contacts VALUES (?,?)", zip(ids, contacts))
            db.execute("PRAGMA query_only = ON")
            expected = db.execute(query).fetchall()
            db.execute("PRAGMA query_only = OFF")
            rows = csv.DictReader(io.StringIO(report, newline=""), strict=True)
            actual = [(r["ticket"], int(r["export_rows"]), r["finding"]) for r in rows]
            if actual != expected or len(actual) != 3:
                raise SystemExit(f"Mismatch for {ids}: CSV {actual}, SQLite {expected}")
            if with_cli:
                check_cli(Path(scratch), tickets, staged, expected)
    if remaining:
        raise SystemExit(f"Missing scenarios: {sorted(remaining)}")
    if with_cli:
        print("Convert Flower reproduced all 686 decisions and record numbers.")
    print("All 2,058 ticket findings across 686 assignments agree with SQLite.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--with-cli", action="store_true", help="also run Convert Flower on both downloads")
    check(parser.parse_args().with_cli)
