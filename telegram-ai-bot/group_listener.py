"""
Telethon ile grup mesajlarını dinleyen modül.
Telethon bir "userbot" kütüphanesidir - kendi Telegram hesabınla gruplardaki
mesajları okuyabilirsin (bot'lar gruplardaki tüm mesajları göremez).
"""

from telethon import TelegramClient, events
from config import TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_PHONE
from message_store import store_message

client = TelegramClient("session", TELEGRAM_API_ID, TELEGRAM_API_HASH)

MONITORED_GROUPS: list[int] = []


@client.on(events.NewMessage(chats=MONITORED_GROUPS if MONITORED_GROUPS else None))
async def handler(event):
    if not event.is_group and not event.is_channel:
        return

    chat = await event.get_chat()
    sender = await event.get_sender()

    chat_title = getattr(chat, "title", "Bilinmeyen Grup")
    sender_name = ""
    if sender:
        sender_name = getattr(sender, "first_name", "") or ""
        if getattr(sender, "last_name", ""):
            sender_name += f" {sender.last_name}"
        if not sender_name:
            sender_name = getattr(sender, "username", "Anonim") or "Anonim"

    text = event.raw_text
    if not text or len(text.strip()) < 3:
        return

    store_message(
        chat_id=chat.id,
        chat_title=chat_title,
        sender=sender_name,
        text=text,
    )


async def start_listener():
    await client.start(phone=TELEGRAM_PHONE)
    print("✅ Grup dinleyici baslatıldı!")

    if MONITORED_GROUPS:
        print(f"📡 Izlenen gruplar: {MONITORED_GROUPS}")
    else:
        print("📡 Tum gruplardaki mesajlar izleniyor")

    await client.run_until_disconnected()


async def get_joined_groups():
    """Katıldıgın grupları listele - grup ID'lerini bulmak icin kullan."""
    await client.start(phone=TELEGRAM_PHONE)
    dialogs = await client.get_dialogs()
    groups = []
    for d in dialogs:
        if d.is_group or d.is_channel:
            groups.append({"id": d.id, "title": d.title})
    return groups
