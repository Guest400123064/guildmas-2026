#!/usr/bin/env python3
"""Holiday Changelog Elf for 12 Days of Guildmas (Stop D).

Summarizes recent git commits into a festive Markdown changelog and optionally
sends the digest to a Slack/Discord webhook.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import subprocess
import urllib.request
from pathlib import Path


def fetch_commits(repo: Path, limit: int) -> list[tuple[str, str, str]]:
    res = subprocess.run(
        ["git", "-C", str(repo), "log", f"-n{limit}", "--pretty=format:%h\t%an\t%s"],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        return []
    rows = []
    for line in res.stdout.splitlines():
        parts = line.split("\t", 2)
        if len(parts) == 3:
            rows.append((parts[0], parts[1], parts[2]))
    return rows


def build_changelog(repo: Path, commits: list[tuple[str, str, str]]) -> str:
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    feats, fixes, others = [], [], []
    for sha, author, subject in commits:
        item = f"- `{sha}` {subject} *(by {author})*"
        lower = subject.lower()
        if lower.startswith("feat"):
            feats.append(item)
        elif lower.startswith("fix"):
            fixes.append(item)
        else:
            others.append(item)

    lines = [
        "# Holiday Changelog Elf Digest",
        "",
        f"- **Repository**: `{repo.name}`",
        f"- **Generated**: {now}",
        f"- **Commits Reviewed**: {len(commits)}",
        "",
        "## New Presents (Features)",
        *(feats or ["- No new feature commits in this window."]),
        "",
        "## Chimney Repairs (Fixes)",
        *(fixes or ["- No bugfix commits in this window."]),
        "",
        "## Workshop Notes (Other)",
        *(others or ["- No other commits in this window."]),
        "",
    ]
    return "\n".join(lines)


def post_webhook(url: str, body: str) -> None:
    payload = json.dumps({"text": body}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(f"Webhook delivered: HTTP {resp.status}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Guildmas Holiday Changelog Elf")
    parser.add_argument("--repo", default=".", help="Git repository path")
    parser.add_argument("--limit", type=int, default=15, help="Max commits to include")
    parser.add_argument("--out", default="HOLIDAY_CHANGELOG.md", help="Output Markdown path")
    parser.add_argument("--webhook-url", default="", help="Optional webhook URL")
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    commits = fetch_commits(repo, args.limit)
    digest = build_changelog(repo, commits)

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = repo / out_path
    out_path.write_text(digest, encoding="utf-8")
    print(digest)
    print(f"Saved changelog to {out_path}")

    if args.webhook_url:
        post_webhook(args.webhook_url, digest)


if __name__ == "__main__":
    main()
