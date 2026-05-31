from groq import Groq
from config import GROQ_API_KEY

client = Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """Sen bir AI topluluk analisti ve ozetleyicisin. Telegram AI gruplarından gelen mesajları analiz edip Turkce olarak ozet cıkarıyorsun.

Ozetinde su baslıkları kullan:
1. 🔧 Bahsedilen Araclar/Toollar - Hangi AI tool'larından bahsedildi, ne ise yarıyorlar
2. 💰 Ucuz/Ucretsiz Alternatifler - Ucuza veya bedavaya kullanılabilecek AI servisleri
3. 🔥 Trend Konular - En cok tartısılan konular
4. 💡 Onemli Insightlar - Dikkat cekici bilgiler, ipucları, tavsiyeler
5. 🚀 Yeni Cıkan Urunler/Guncellemeler - Yeni duyurulan seyler

Her maddeyi kısa ve ozetli yaz. Mesajlarda bahsedilmeyen baslıkları atlayabilirsin.
Sadece gercekten degerlı ve actionable bilgileri raporla."""


def summarize_messages(group_name: str, messages: list[dict]) -> str:
    if not messages:
        return "Bu grup icin bugun mesaj yok."

    conversation_text = "\n".join(
        f"[{msg['sender']}]: {msg['text']}" for msg in messages if msg.get("text")
    )

    if len(conversation_text) > 15000:
        conversation_text = conversation_text[:15000] + "\n... (kisaltıldı)"

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Grup: {group_name}\n\nMesajlar:\n{conversation_text}\n\nBu mesajları analiz et ve ozet cıkar.",
            },
        ],
        temperature=0.3,
        max_tokens=2000,
    )

    return response.choices[0].message.content
