from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from check_public_links import check


class PublicLinkTests(unittest.TestCase):
    def setUp(self):
        work = TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.write("index.html", '<h1 id="início">Creator</h1>')
        self.write("pro.html", '<h1 id="projetos">Projetos</h1>')
        self.write("media/abertura-th.html", '<a href="../#in%C3%ADcio">Voltar</a>')
        self.write("assets/curriculo.pdf", "%PDF-demo")

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_text(text, encoding="utf-8")

    def test_allows_links_with_query_escaped_ids_and_external_schemes(self):
        self.write("pro.html", '''
            <a href="./?modo=creator#in%C3%ADcio">Creator</a>
            <a href="https://gabrielteodoro7.github.io/meu-site/pro.html#antigo">Âncora antiga</a>
            <a href="assets/curriculo.pdf#page=2">Currículo</a>
            <a href="https://kick.com/souoth">KICK</a>
            <a href="mailto:example@example.org">Contato</a>
            <a href="#:~:text=Projetos">Texto</a>
            <a href="#">Topo</a><a name="antigo"></a>
        ''')
        self.assertEqual(check(self.root), [])

    def test_reports_missing_file_and_blames_link_source(self):
        self.write("index.html", '<a href="assets/renomeado.pdf?rev=2">Currículo</a>')
        self.assertTrue(any("index.html:1:" in e and "assets/renomeado.pdf" in e
                            for e in check(self.root)))

    def test_reports_missing_anchor_on_another_page(self):
        self.write("index.html", '<a href="pro.html#projeto">Projetos</a>')
        self.assertTrue(any("âncora" in e and "pro.html#projeto" in e
                            for e in check(self.root)))

    def test_reports_lost_github_pages_prefix_in_root_relative_link(self):
        self.write("index.html", '<a href="/pro.html#projetos">Projetos</a>')
        self.assertTrue(any("fora" in e and "/pro.html" in e for e in check(self.root)))

    def test_reports_a_static_link_that_escapes_the_bundle(self):
        self.write("index.html", '<a href="%2E%2E/pro.html">Projetos</a>')
        self.assertTrue(any("fora" in e for e in check(self.root)))
