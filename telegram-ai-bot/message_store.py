import json
import os
from datetime import datetime, timezone
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)


def get_today_file():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return DATA_DIR / f"messages_{today}.json"


def store_message(chat_id: int, chat_title: str, sender: str, text: str):
    filepath = get_today_file()

    messages = []
    if filepath.exists():
        with open(filepath, "r", encoding="utf-8") as f:
            messages = json.load(f)

    messages.append({
        "chat_id": chat_id,
        "chat_title": chat_title,
        "sender": sender,
        "text": text,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })

    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(messages, f, ensure_ascii=False, indent=2)


def get_today_messages() -> list[dict]:
    filepath = get_today_file()
    if not filepath.exists():
        return []
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)


def get_messages_by_group() -> dict[str, list[dict]]:
    messages = get_today_messages()
    groups = {}
    for msg in messages:
        title = msg["chat_title"]
        if title not in groups:
            groups[title] = []
        groups[title].append(msg)
    return groups


def clear_today_messages():
    filepath = get_today_file()
    if filepath.exists():
        os.remove(filepath)
