"""Compare all 27 simulated downloads against the independent SQLite review."""
import csv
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
import {accounts,reviewCSV} from './imports/reconcile.mjs'
for(const a of accounts)for(const b of accounts)for(const c of accounts){
  const ids=[a,b,c]
  console.log(JSON.stringify([ids,reviewCSV(ids)]))
}
"""


def check():
    if not QUERY.is_file():
        raise SystemExit("Place technical-support-portfolio beside this checkout to run the SQL comparison.")
    query = QUERY.read_text(encoding="utf-8")
    output = subprocess.check_output(["node", "--input-type=module", "-e", EXPORTS], cwd=ROOT, text=True)
    accounts = ["001", "002", "003"]
    contacts = ["North", "East", "West"]
    remaining = set(itertools.product(accounts, repeat=3))
    with closing(sqlite3.connect(":memory:")) as db:
        db.executescript("""
            CREATE TABLE tickets(ticket TEXT, account TEXT);
            CREATE TABLE directory(account TEXT, contact TEXT);
            CREATE TABLE staged_contacts(account TEXT, contact TEXT);
        """)
        db.executemany("INSERT INTO tickets VALUES (?,?)", zip("ABC", accounts))
        db.executemany("INSERT INTO directory VALUES (?,?)", zip(accounts, contacts))
        for line in output.splitlines():
            ids, report = json.loads(line)
            remaining.remove(tuple(ids))
            db.execute("DELETE FROM staged_contacts")
            db.executemany("INSERT INTO staged_contacts VALUES (?,?)", zip(ids, contacts))
            db.execute("PRAGMA query_only = ON")
            expected = db.execute(query).fetchall()
            db.execute("PRAGMA query_only = OFF")
            rows = csv.DictReader(io.StringIO(report, newline=""), strict=True)
            actual = [(r["ticket"], int(r["export_rows"]), r["finding"]) for r in rows]
            if actual != expected or len(actual) != 3:
                raise SystemExit(f"Mismatch for {ids}: CSV {actual}, SQLite {expected}")
    if remaining:
        raise SystemExit(f"Missing scenarios: {sorted(remaining)}")
    print("All 81 ticket findings across 27 assignments agree with SQLite.")


if __name__ == "__main__":
    check()
