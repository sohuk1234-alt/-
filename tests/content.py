"""Compare course content, references and positional identifiers to a pinned Git tree."""
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SITE = "Knowledge_Studio_V4"
BASE = "1ee4957a568bc6b12005b1225c5b1d2de88273db"
COURSES = ("american", "inter-korean", "parliament", "parties", "sea")


class Snapshot(HTMLParser):
    def __init__(self):
        super().__init__()
        self.static = []
        self.data = {}
        self.section = None
        self.tags = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style"):
            self.section = attrs.get("id") if attrs.get("type") == "application/json" else tag
        if tag not in ("script", "style", "link"):
            keys = [(k, v) for k, v in attrs.items() if k.startswith("data-") or k in ("id", "href", "src", "alt")]
            if keys:
                self.tags.append((tag, keys))

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.section = None

    def handle_data(self, data):
        if self.section in ("style", "script"):
            return
        if self.section:
            self.data[self.section] = json.loads(data)
        elif data.strip():
            self.static.append(data.strip())


def baseline(path):
    return subprocess.check_output(["git", "show", f"{BASE}:{SITE}/{path}"], cwd=ROOT).decode()


def sections(course, html):
    parser = Snapshot()
    parser.feed(html)
    result = {"static text": parser.static, "anchors, links and data attributes": parser.tags}
    result.update(parser.data)
    if course == "parliament":
        for name in ("cards", "originals", "chapters"):
            raw = html.split(name + "=", 1)[1]
            result[name] = json.JSONDecoder().raw_decode(raw)[0]
    return result


def differences(a, b, path):
    if type(a) is not type(b):
        yield path
    elif isinstance(a, dict):
        for key in sorted(a.keys() | b.keys()):
            if key not in a or key not in b:
                yield f"{path}/{key}"
            else:
                yield from differences(a[key], b[key], f"{path}/{key}")
    elif isinstance(a, (tuple, list)):
        if len(a) != len(b):
            yield f"{path} (length {len(a)} -> {len(b)})"
        for i, (old, new) in enumerate(zip(a, b)):
            label = old.get("id", i) if isinstance(old, dict) else i
            yield from differences(old, new, f"{path}/{label}")
    elif a != b:
        yield path


def main():
    failures = []
    for course in COURSES:
        path = course + "/index.html"
        old = baseline(path)
        current = (ROOT / SITE / path).read_bytes().decode()
        if old != current:
            failures.extend(differences(sections(course, old), sections(course, current), course))
        print(f"{course}: {'byte-identical' if current == old else 'compared protected fields'}")
    path = "assets/search-index.js"
    def index(text):
        return json.loads(text.split("=", 1)[1].strip().removesuffix(";"))
    current = index((ROOT / SITE / path).read_bytes().decode())
    failures.extend(differences(index(baseline(path)), current, "search index"))
    print(f"search index: {len(current)} rows; protected differences: {len(failures)}")
    if failures:
        sys.exit("\n".join(failures[:40]))


if __name__ == "__main__":
    main()
