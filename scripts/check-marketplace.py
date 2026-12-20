#!/usr/bin/env python3
"""Checks that the marketplace catalog, the plugin folders and the root documents agree.

- Every folder in plugins/ has one catalog entry, and every entry one folder, sourced as ./plugins/<name>.
- The folder, the entry and the plugin's manifest share one name, and the version sits only in the manifest.
- Relative links in the root Markdown files lead to existing files.

Standard library only. Exits 1 with one line per problem.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Claude Code refuses "claude-plugins" here: it reads as an official Anthropic marketplace.
MARKETPLACE = "fabio-claude-plugins"


def main():
    problems = []
    catalog = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text(encoding="utf-8"))
    if catalog.get("name") != MARKETPLACE:
        problems.append(f"the marketplace is named {catalog.get('name')}, not {MARKETPLACE}; installs depend on it")
    entries = catalog.get("plugins", [])
    listed = [entry.get("name") for entry in entries]
    folders = sorted(path.parent.parent.name for path in ROOT.glob("plugins/*/.claude-plugin/plugin.json"))
    if sorted(listed) != folders:
        problems.append(f"the catalog lists {sorted(listed)}, plugins/ has {folders}")
    for entry in entries:
        name = entry.get("name")
        if entry.get("source") != f"./plugins/{name}":
            problems.append(f"{name}: source is {entry.get('source')}, not ./plugins/{name}")
        if "version" in entry:
            problems.append(f"{name}: the version belongs only in its plugin.json")
        manifest = ROOT / "plugins" / str(name) / ".claude-plugin/plugin.json"
        if manifest.is_file() and json.loads(manifest.read_text(encoding="utf-8")).get("name") != name:
            problems.append(f"{name}: plugin.json has another name")
    for document in sorted(ROOT.glob("*.md")):
        for target in re.findall(r"\]\(([^)\s]+)\)", document.read_text(encoding="utf-8")):
            if re.match(r"[a-z]+:", target) or target.startswith("#"):
                continue
            if not (ROOT / target.split("#")[0]).exists():
                problems.append(f"{document.name}: broken link {target}")
    for problem in problems:
        print(problem, file=sys.stderr)
    if not problems:
        print("ok: " + ", ".join(folders))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
