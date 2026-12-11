"""Check the public Resenha index without requiring a Markdown mirror."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import unicodedata


def studio_slug(title):
    """Match the Studio's generated filenames for posts on the same date."""
    folded = unicodedata.normalize("NFD", title.lower())
    plain = re.sub(r"[\u0300-\u036f]", "", folded)
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:60] or "post"


def valid_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def reject_constant(value):
    # Python accepts NaN and Infinity by default; the browser does not.
    raise ValueError("Constante fora do padrão JSON")


def check(root):
    try:
        raw = (root / "posts.json").read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return ["posts.json: arquivo ausente ou ilegível em UTF-8."]
    try:
        posts = json.loads(raw, parse_constant=reject_constant)
    except json.JSONDecodeError as exc:
        return [f"posts.json: JSON inválido (linha {exc.lineno}, coluna {exc.colno})."]
    except ValueError:
        return ["posts.json: JSON inválido."]
    if not isinstance(posts, list):
        return ["posts.json: o índice precisa ser uma lista de publicações."]

    problems, seen = [], {}
    for number, post in enumerate(posts, start=1):
        prefix = f"posts.json: entrada {number}"
        if not isinstance(post, dict):
            problems.append(f"{prefix}: esperava um objeto.")
            continue
        title, body, day = (post.get(key) for key in ("title", "text", "date"))
        title_ok = isinstance(title, str) and bool(title.strip())
        day_ok = valid_date(day)
        if not title_ok:
            problems.append(f"{prefix}: title precisa ser um texto não vazio.")
        if not isinstance(body, str) or not body.strip():
            problems.append(f"{prefix}: text precisa ser um texto não vazio.")
        if not day_ok:
            problems.append(f"{prefix}: date precisa ser uma data válida no formato AAAA-MM-DD.")
        if title_ok and day_ok:
            key = day, studio_slug(title)
            if key in seen:
                problems.append(f"{prefix}: título e data colidem com a entrada {seen[key]} no GT Studio.")
            else:
                seen[key] = number
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    problems = check(args.root)
    if problems:
        print("\n".join(problems))
        return 1
    print("Índice da Resenha conferido: JSON, campos obrigatórios, datas e duplicatas.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
