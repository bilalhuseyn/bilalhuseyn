#!/bin/bash
#############################################
# TEK KOMUTLA KURULUM - VPS'e yapistir calistir
# Digital Ocean Ubuntu VPS icin
#############################################
set -e

echo "========================================"
echo "🤖 Telegram AI Bot - Tek Tikla Kurulum"
echo "========================================"

# 1. Sistem guncelle
echo "📦 Sistem guncelleniyor..."
apt update -y && apt install -y python3 python3-pip python3-venv git

# 2. Repo'yu klonla
echo "📥 Kod indiriliyor..."
cd /root
rm -rf bilalhuseyn
git clone https://github.com/bilalhuseyn/bilalhuseyn.git
cd bilalhuseyn
git checkout claude/eloquent-brown-BILT6
cd telegram-ai-bot

# 3. Virtual environment
echo "🐍 Python ortami kuruluyor..."
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip setuptools
pip install -r requirements.txt

# 4. .env dosyasi kontrol
if [ ! -f ".env" ]; then
    echo "⚠️  .env dosyasi bulunamadi. Kurulumdan sonra olusturulacak."
    cp .env.example .env
    echo "📝 .env.example kopyalandi → .env dosyasini duzenlemen gerekiyor!"
fi

# 5. Data dizini
mkdir -p data

# 6. Systemd servisi olustur
cat > /etc/systemd/system/telegram-ai-bot.service << 'SVCEOF'
[Unit]
Description=Telegram AI Community Tracker Bot
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/root/bilalhuseyn/telegram-ai-bot
Environment=PATH=/root/bilalhuseyn/telegram-ai-bot/venv/bin:/usr/bin
ExecStart=/root/bilalhuseyn/telegram-ai-bot/venv/bin/python bot.py
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
SVCEOF

systemctl daemon-reload
systemctl enable telegram-ai-bot

echo ""
echo "========================================"
echo "✅ KURULUM TAMAMLANDI!"
echo "========================================"
echo ""
echo "Simdi su adimlari takip et:"
echo ""
echo "ADIM 1: Telethon dogrulama (bir kerelik)"
echo "  cd /root/bilalhuseyn/telegram-ai-bot"
echo "  source venv/bin/activate"
echo "  python list_groups.py"
echo "  → Telegram sana kod gonderecek, onu gir"
echo "  → Grup listesi gorunecek"
echo ""
echo "ADIM 2: Botu baslat"
echo "  systemctl start telegram-ai-bot"
echo "  systemctl status telegram-ai-bot"
echo ""
echo "ADIM 3: Loglari izle"
echo "  journalctl -u telegram-ai-bot -f"
echo ""
