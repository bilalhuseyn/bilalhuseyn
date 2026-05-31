"""Ana Telegram Bot - komutlar ve günlük zamanlayıcı."""

import asyncio
import logging
from telegram import Update
from telegram.ext import (
    Application,
    CommandHandler,
    ContextTypes,
)
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from config import TELEGRAM_BOT_TOKEN, ADMIN_USER_ID, SUMMARY_HOUR, SUMMARY_MINUTE
from daily_summary import generate_daily_report, send_daily_summary
from message_store import get_messages_by_group, get_today_messages
from group_listener import client as telethon_client, start_listener, TELEGRAM_PHONE

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID:
        await update.message.reply_text("⛔ Yetkin yok.")
        return
    await update.message.reply_text(
        "🤖 AI Topluluk Takip Botu aktif!\n\n"
        "Komutlar:\n"
        "/ozet - Anlık özet al\n"
        "/durum - Bugünkü mesaj sayısı\n"
        "/gruplar - İzlenen gruplar"
    )


async def summary_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID:
        await update.message.reply_text("⛔ Yetkin yok.")
        return

    await update.message.reply_text("⏳ Özet hazırlanıyor...")
    report = generate_daily_report()

    chunks = split_message(report, 4000)
    for chunk in chunks:
        await update.message.reply_text(chunk, parse_mode="Markdown")


async def status_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID:
        await update.message.reply_text("⛔ Yetkin yok.")
        return

    groups = get_messages_by_group()
    total = len(get_today_messages())

    text = f"📊 *Bugünkü Durum*\n\nToplam mesaj: {total}\n\n"
    for name, msgs in groups.items():
        text += f"• {name}: {len(msgs)} mesaj\n"

    if not groups:
        text += "Henüz mesaj yok."

    await update.message.reply_text(text, parse_mode="Markdown")


async def groups_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID:
        await update.message.reply_text("⛔ Yetkin yok.")
        return

    from group_listener import MONITORED_GROUPS
    if MONITORED_GROUPS:
        text = "📡 *İzlenen Grup ID'leri:*\n\n"
        for gid in MONITORED_GROUPS:
            text += f"• `{gid}`\n"
    else:
        text = "📡 Tüm katıldığın gruplar izleniyor (filtre yok)."

    await update.message.reply_text(text, parse_mode="Markdown")


def split_message(text: str, max_length: int = 4000) -> list[str]:
    if len(text) <= max_length:
        return [text]
    chunks = []
    while text:
        if len(text) <= max_length:
            chunks.append(text)
            break
        split_point = text.rfind("\n", 0, max_length)
        if split_point == -1:
            split_point = max_length
        chunks.append(text[:split_point])
        text = text[split_point:].lstrip("\n")
    return chunks


async def scheduled_summary(app: Application):
    """Zamanlayıcı tarafından tetiklenen günlük özet."""
    bot = app.bot
    await send_daily_summary(bot, ADMIN_USER_ID)
    logger.info("Günlük özet gönderildi.")


async def run_telethon():
    """Telethon client'ı başlat."""
    from config import TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_PHONE
    await telethon_client.start(phone=TELEGRAM_PHONE)
    logger.info("Telethon dinleyici aktif.")
    await telethon_client.run_until_disconnected()


def main():
    app = Application.builder().token(TELEGRAM_BOT_TOKEN).build()

    app.add_handler(CommandHandler("start", start_command))
    app.add_handler(CommandHandler("ozet", summary_command))
    app.add_handler(CommandHandler("durum", status_command))
    app.add_handler(CommandHandler("gruplar", groups_command))

    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        scheduled_summary,
        "cron",
        hour=SUMMARY_HOUR,
        minute=SUMMARY_MINUTE,
        args=[app],
    )
    scheduler.start()
    logger.info(f"Günlük özet zamanlandı: {SUMMARY_HOUR:02d}:{SUMMARY_MINUTE:02d} UTC")

    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    loop.create_task(run_telethon())

    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
