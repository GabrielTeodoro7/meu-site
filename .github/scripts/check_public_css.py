"""Catch encoding accidents early. Browser QA still verifies CSS behavior."""

import argparse
import base64
import binascii
import re
import sys
from pathlib import Path


PUBLIC_DIRS = ("posts", "assets", "images", "media", "certificates")
MAX_SIZE = 2 * 1024 * 1024
BASE64_TEXT = re.compile(rb"[A-Za-z0-9+/]+={0,2}")


def is_whole_file_base64(data):
    # Legitimate CSS, including embedded data URLs, has delimiters that
    # aren't in the Base64 alphabet. Only inspect an entirely encoded file.
    compact = b"".join(data.split())
    if len(compact) < 24 or len(compact) % 4 or not BASE64_TEXT.fullmatch(compact):
        return False
    try:
        decoded = base64.b64decode(compact, validate=True)
    except binascii.Error:
        return False
    return base64.b64encode(decoded) == compact


def check(root):
    paths = list(root.glob("*.css"))
    failures = []
    for name in PUBLIC_DIRS:
        directory = root / name
        if directory.is_symlink():
            failures.append(f"{name}: diretório público não pode ser um link simbólico.")
        elif directory.is_dir():
            paths.extend(directory.rglob("*.css"))
    if not paths:
        failures.append("Nenhuma folha .css foi encontrada na raiz pública.")
    for path in sorted(paths):
        label = path.relative_to(root).as_posix()
        try:
            if path.is_symlink() or not path.is_file():
                failures.append(f"{label}: use um arquivo regular, não um link.")
                continue
            if path.stat().st_size > MAX_SIZE:
                failures.append(f"{label}: CSS acima do limite de 2 MiB por arquivo.")
                continue
            data = path.read_bytes()
            data.decode("utf-8-sig")
        except UnicodeDecodeError:
            failures.append(f"{label}: salve a folha como texto UTF-8.")
            continue
        except OSError:
            failures.append(f"{label}: não foi possível ler a folha.")
            continue
        if b"\0" in data:
            failures.append(f"{label}: conteúdo binário inválido para CSS.")
        elif is_whole_file_base64(data.removeprefix(b"\xef\xbb\xbf")):
            failures.append(f"{label}: folha inteira codificada em Base64. Envie o texto CSS em UTF-8, não sua codificação.")
    return len(paths), failures


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("."))
    args = parser.parse_args()
    number, failures = check(args.root)
    if failures:
        for message in failures:
            print(message, file=sys.stderr)
        return 1
    print(f"{number} folhas públicas verificadas em UTF-8.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
