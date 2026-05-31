# Telegram AI Topluluk Takip Botu

AI topluluklarındaki mesajları izleyip günlük özet çıkaran Telegram botu.

## Akış

```
Telegram Grupları → Mesaj Toplama → Groq ile Özetleme → Grok ile Doğrulama → Sana Özet
```

## Kurulum

### 1. Gereksinimler

```bash
pip install -r requirements.txt
```

### 2. API Anahtarları

`.env.example` dosyasını `.env` olarak kopyala ve doldur:

```bash
cp .env.example .env
```

**Gereken API'ler:**

| Servis | Nereden Alınır | Maliyet |
|--------|----------------|---------|
| Telegram Bot | [@BotFather](https://t.me/BotFather) | Ücretsiz |
| Telegram API | [my.telegram.org](https://my.telegram.org) | Ücretsiz |
| Groq API | [console.groq.com](https://console.groq.com) | Ücretsiz (günlük limit) |
| xAI Grok API | [console.x.ai](https://console.x.ai) | $25/ay free credit |

### 3. Grup ID'lerini Bul

```bash
python list_groups.py
```

Çıkan ID'leri `group_listener.py` içindeki `MONITORED_GROUPS` listesine ekle.
Boş bırakırsan tüm gruplar izlenir.

### 4. Çalıştır

```bash
python bot.py
```

## Bot Komutları

| Komut | Açıklama |
|-------|----------|
| `/start` | Bot bilgisi |
| `/ozet` | Anlık özet al |
| `/durum` | Bugünkü mesaj istatistikleri |
| `/gruplar` | İzlenen grupları göster |

## Mimari

- **Telethon**: Userbot olarak grup mesajlarını okur (botlar privacy mode'da tüm mesajları göremez)
- **Groq API**: Llama 3.3 70B ile ücretsiz özetleme
- **xAI Grok API**: X/Twitter verisiyle doğrulama ve ek insight
- **APScheduler**: Her gün belirlenen saatte otomatik özet

## Notlar

- Groq ücretsiz tier: ~30 istek/dakika, günde ~14.400 istek (bolca yeterli)
- Grok API: Aylık $25 free credit ile başlıyor, günde 1 çağrı = neredeyse maliyetsiz
- İlk çalıştırmada Telethon senden doğrulama kodu isteyecek (bir kerelik)
