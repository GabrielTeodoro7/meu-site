"""Check the Creator catalog, channel links and live agenda before publishing."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from check_public_posts import reject_constant, valid_date


HOSTS = {
    "kick": ("kick.com",),
    "youtube": ("youtube.com", "youtu.be"),
    "instagram": ("instagram.com",),
    "tiktok": ("tiktok.com",),
    "twitch": ("twitch.tv",),
}
VIDEO_HOSTS = tuple(host for hosts in HOSTS.values() for host in hosts)


def publisher_link(value, hosts):
    if not isinstance(value, str) or re.search(r"[\s\x00-\x1f\x7f\\]", value):
        return False
    try:
        url = urlsplit(value)
        host = url.hostname or ""
        return (url.scheme == "https" and url.username is None and url.password is None
                and url.port in (None, 443)
                and any(host == allowed or host.endswith("." + allowed) for allowed in hosts))
    except ValueError:
        return False


def valid_timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}"
        r"(?::[0-9]{2}(?:\.[0-9]{1,6})?)?(?:[Zz]|[+-][0-9]{2}:[0-5][0-9])", value
    ):
        return False
    try:
        datetime.fromisoformat(value.upper().replace("Z", "+00:00"))
    except ValueError:
        return False
    return True


def check(root):
    try:
        raw = (root / "creator.json").read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return ["creator.json: arquivo ausente ou ilegível em UTF-8."]
    try:
        config = json.loads(raw, parse_constant=reject_constant)
    except json.JSONDecodeError as exc:
        return [f"creator.json: JSON inválido (linha {exc.lineno}, coluna {exc.colno})."]
    except ValueError:
        return ["creator.json: JSON inválido."]
    if not isinstance(config, dict):
        return ["creator.json: a configuração precisa ser um objeto."]

    errors = []
    channels = config.get("channels")
    if not isinstance(channels, dict):
        errors.append("creator.json: channels precisa ser um objeto; use {} se não houver canais.")
    else:
        for platform, hosts in HOSTS.items():
            if platform in channels and channels[platform] != "" and not publisher_link(channels[platform], hosts):
                errors.append(f"creator.json: channels.{platform} precisa estar vazio ou apontar para a plataforma em HTTPS.")

    live = config.get("nextLive")
    if live is not None:
        if not isinstance(live, dict) or not valid_timestamp(live.get("date")):
            errors.append("creator.json: nextLive.date precisa ser um horário ISO válido com fuso; use nextLive: null sem transmissão.")
        if isinstance(live, dict) and "title" in live and not isinstance(live["title"], str):
            errors.append("creator.json: nextLive.title precisa ser texto.")

    videos = config.get("videos")
    if not isinstance(videos, list):
        return errors + ["creator.json: videos precisa ser uma lista; use [] se não houver vídeos."]
    for i, video in enumerate(videos, 1):
        prefix = f"creator.json: vídeo {i}"
        if not isinstance(video, dict):
            errors.append(f"{prefix} precisa ser um objeto.")
            continue
        if not isinstance(video.get("title"), str) or not video["title"].strip():
            errors.append(f"{prefix}: title precisa ser um texto não vazio.")
        if not publisher_link(video.get("url"), VIDEO_HOSTS):
            errors.append(f"{prefix}: url precisa apontar para uma plataforma suportada em HTTPS.")
        if "date" in video and not valid_date(video["date"]):
            errors.append(f"{prefix}: date precisa ser uma data válida no formato AAAA-MM-DD.")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    errors = check(parser.parse_args().root)
    if errors:
        print("\n".join(errors))
        return 1
    print("Configuração do Creator conferida: canais, agenda e catálogo.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
