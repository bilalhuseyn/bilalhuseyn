"""Günlük özet oluşturup Telegram üzerinden gönderen modül."""

from message_store import get_messages_by_group, clear_today_messages
from groq_summarizer import summarize_messages
from grok_verifier import verify_summary


def generate_daily_report() -> str:
    groups = get_messages_by_group()

    if not groups:
        return "📭 Bugün izlenen gruplardan mesaj gelmedi."

    full_report = "📊 *GÜNLÜK AI TOPLULUK ÖZETİ*\n"
    full_report += "=" * 40 + "\n\n"

    all_summaries = []

    for group_name, messages in groups.items():
        full_report += f"\n📌 *{group_name}* ({len(messages)} mesaj)\n"
        full_report += "-" * 30 + "\n"

        summary = summarize_messages(group_name, messages)
        full_report += summary + "\n\n"
        all_summaries.append(summary)

    combined_summary = "\n---\n".join(all_summaries)
    full_report += "\n" + "=" * 40 + "\n"
    full_report += "🔍 *GROK DOĞRULAMA RAPORU*\n"
    full_report += "-" * 30 + "\n"

    verification = verify_summary(combined_summary)
    full_report += verification + "\n"

    return full_report


async def send_daily_summary(bot, admin_user_id: int):
    report = generate_daily_report()

    chunks = split_message(report, 4000)
    for chunk in chunks:
        await bot.send_message(
            chat_id=admin_user_id,
            text=chunk,
            parse_mode="Markdown",
        )

    clear_today_messages()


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
