from openai import OpenAI
from config import XAI_API_KEY

client = OpenAI(
    api_key=XAI_API_KEY,
    base_url="https://api.x.ai/v1",
)

SYSTEM_PROMPT = """Sen bir fact-checker ve dogrulama uzmanısın. Sana verilen AI ile ilgili bilgileri X (Twitter) ve genel internet bilgilerinle dogrula.

Her bilgi icin:
- ✅ Dogrulandı - Bilgi dogru ve guncel
- ⚠️ Kısmen Dogru - Bazı kısımları dogru ama eksik/eski olabilir
- ❌ Yanlis/Eski - Bilgi artık gecerli degil

Ek olarak:
- X'te bu konuyla ilgili guncel tartısmalar varsa kısaca bahset
- Fiyat bilgisi varsa guncel fiyatı dogrula
- Alternatif/daha iyi secenekler varsa belirt

Turkce cevap ver. Kısa ve ozetli ol."""


def verify_summary(summary: str) -> str:
    if not XAI_API_KEY:
        return "⚠️ xAI API key ayarlanmamıs, dogrulama atlandı."

    response = client.chat.completions.create(
        model="grok-3-mini",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Asagıdaki AI toplulugu ozetini X/Twitter ve bilgin ile dogrula:\n\n{summary}",
            },
        ],
        temperature=0.3,
        max_tokens=2000,
    )

    return response.choices[0].message.content
