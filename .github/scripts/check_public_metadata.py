"""Check published URLs and share cards in source or the assembled Pages bundle."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import struct
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

SITE = "https://gabrielteodoro7.github.io/meu-site/"
PAGES = {"index.html": ("", "creator"), "pro.html": ("pro.html", "pro")}
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


class Head(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.open = False
        self.canonicals = []
        self.meta = {}
        self.dependencies = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "script" and values.get("src"):
            self.dependencies.append(values["src"])
        if tag == "link" and "stylesheet" in (values.get("rel") or "").lower().split():
            self.dependencies.append(values.get("href") or "")
        if tag == "head":
            self.open = True
        if not self.open:
            return
        if tag == "link" and "canonical" in (values.get("rel") or "").lower().split():
            self.canonicals.append(values.get("href") or "")
        if tag == "meta":
            key = (values.get("name") or values.get("property") or "").lower()
            self.meta.setdefault(key, []).append((values.get("content") or "").strip())

    def handle_endtag(self, tag):
        if tag == "head":
            self.open = False

    def one(self, key):
        values = self.meta.get(key, [])
        return values[0] if len(values) == 1 and values[0] else ""

    def robot_rules(self):
        return {rule for name in ("robots", "googlebot", "bingbot")
                for value in self.meta.get(name, [])
                for rule in value.lower().replace(",", " ").split()}


def missing_dependencies(root, name, head):
    """Resolve same-site HTML references as GitHub Pages serves the project."""
    base = urlsplit(SITE)
    problems = []
    for ref in sorted(set(head.dependencies)):
        target = urlsplit(urljoin(SITE + name, ref))
        if (target.scheme, target.netloc) != (base.scheme, base.netloc):
            continue
        path = unquote(target.path)
        if not ref or not path.startswith(base.path):
            problems.append(f"{name}: recurso fora do endereço do site: {ref!r}.")
            continue
        relative = path[len(base.path):]
        resource = root / relative
        if (not resource.resolve().is_relative_to(root.resolve())
                or not resource.is_file() or resource.is_symlink()):
            problems.append(f"{name}: recurso ausente no pacote público: {ref!r}.")
    return problems


def check(root):
    problems = []
    descriptions = []
    for name, (route, card) in PAGES.items():
        head = Head(root / name)
        problems.extend(missing_dependencies(root, name, head))
        url = SITE + route
        image = f"assets/share-{card}.png"
        if head.canonicals != [url] or head.one("og:url") != url:
            problems.append(f"{name}: canonical e og:url devem apontar para a própria página.")
        if head.robot_rules() & {"noindex", "none"}:
            problems.append(f"{name}: página pública com regra de não indexação.")
        required = ["description", "og:title", "og:description", "og:image:alt"]
        if not all(head.one(key) for key in required):
            problems.append(f"{name}: descrição, título social ou texto alternativo ausente/duplicado.")
        descriptions.append(head.one("description"))
        if (head.one("og:image") != SITE + image or head.one("og:locale") != "pt_BR"
                or head.one("og:type") != "website" or head.one("twitter:card") != "summary_large_image"):
            problems.append(f"{name}: configuração da prévia social incorreta.")
        try:
            with (root / image).open("rb") as file:
                png = file.read(24)
            if len(png) != 24 or png[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0DIHDR":
                raise ValueError
            width, height = struct.unpack(">II", png[16:24])
            if (width, height) != (1200, 630) or (
                str(width), str(height)
            ) != (head.one("og:image:width"), head.one("og:image:height")):
                raise ValueError
        except (OSError, ValueError):
            problems.append(f"{image}: ausente, formato inesperado ou dimensões incorretas.")
    if len(set(descriptions)) != len(PAGES):
        problems.append("Creator e Pro devem ter descrições diferentes.")
    studio = Head(root / "admin.html")
    problems.extend(missing_dependencies(root, "admin.html", studio))
    if "noindex" not in studio.robot_rules():
        problems.append("admin.html: o GT Studio deve manter noindex.")
    sitemap = ElementTree.parse(root / "sitemap.xml").getroot()
    links = [node.text for node in sitemap.findall(f"{NS}url/{NS}loc")]
    if sitemap.tag != f"{NS}urlset" or sorted(links, key=str) != sorted(SITE + route for route, _ in PAGES.values()):
        problems.append("sitemap.xml: inclua somente as URLs oficiais do Creator e do Pro, sem duplicar.")
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    try:
        problems = check(args.root)
    except (OSError, UnicodeError, ValueError, RuntimeError, ElementTree.ParseError):
        problems = ["Não foi possível ler HTML ou sitemap no pacote público."]
    if problems:
        print("\n".join(problems))
        return 1
    print("Metadados, imagens, sitemap, noindex do Studio e recursos HTML locais conferidos.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
