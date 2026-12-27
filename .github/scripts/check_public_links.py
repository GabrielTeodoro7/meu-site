"""Check static navigation targets in the assembled GitHub Pages bundle."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

from check_public_metadata import SITE


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.anchors = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.anchors.add(values["id"])
        if tag in {"a", "area"}:
            href = values.get("href")
            if href is not None:
                self.links.append((self.getpos()[0], href))
        if tag == "a" and values.get("name"):
            self.anchors.add(values["name"])


def check(root):
    root = root.resolve()
    site = urlsplit(SITE)
    pages = {path: Page(path) for path in sorted(root.rglob("*.html"))
             if path.is_file() and path.resolve().is_relative_to(root)}
    problems = []
    if root / "index.html" not in pages:
        return ["index.html: página inicial ausente no pacote público."]
    for source, page in pages.items():
        name = source.relative_to(root).as_posix()
        for line, href in page.links:
            label = f"{name}:{line}: {href!r}"
            try:
                original = urlsplit(href)
                target = urlsplit(urljoin(SITE + name, href))
            except ValueError:
                problems.append(f"{label}: endereço inválido.")
                continue
            if target.scheme not in {"http", "https"} or target.hostname != site.hostname:
                continue
            path = unquote(target.path)
            if not path.startswith(site.path):
                if not original.netloc:
                    problems.append(f"{label}: navegação relativa fora do endereço do site.")
                continue
            resource = (root / path[len(site.path):]).resolve()
            if not resource.is_relative_to(root):
                problems.append(f"{label}: destino fora do pacote público.")
                continue
            if resource.is_dir():
                resource = (resource / "index.html").resolve()
            if not resource.is_relative_to(root) or not resource.is_file():
                problems.append(f"{label}: destino ausente no pacote público.")
                continue
            fragment = unquote(target.fragment.split(":~:", 1)[0])
            if fragment and resource in pages and fragment not in pages[resource].anchors:
                problems.append(f"{label}: âncora HTML inexistente.")
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    args = parser.parse_args()
    try:
        problems = check(args.root)
    except (OSError, UnicodeError, RuntimeError, ValueError):
        problems = ["Não foi possível verificar os links HTML do pacote público."]
    if problems:
        print("\n".join(problems))
        return 1
    print("Links internos e âncoras HTML do pacote público conferidos (sem consultar links externos).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
