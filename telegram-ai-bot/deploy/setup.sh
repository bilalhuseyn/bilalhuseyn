#!/bin/bash
# Digital Ocean VPS Kurulum Scripti
# Ubuntu 22.04/24.04 icin

set -e

echo "🚀 Telegram AI Bot - VPS Kurulumu Basliyor..."

# Sistem guncelle
apt update && apt upgrade -y

# Python ve gerekli paketler
apt install -y python3 python3-pip python3-venv git

# Bot kullanicisi olustur (root ile calistirmamak icin)
if ! id "botuser" &>/dev/null; then
    useradd -m -s /bin/bash botuser
    echo "✅ botuser olusturuldu"
fi

# Bot dizini
BOT_DIR="/home/botuser/telegram-ai-bot"
mkdir -p $BOT_DIR

# Dosyalari kopyala
cp -r /root/bilalhuseyn/telegram-ai-bot/*.py $BOT_DIR/
cp /root/bilalhuseyn/telegram-ai-bot/requirements.txt $BOT_DIR/

# Virtual environment
cd $BOT_DIR
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip setuptools
pip install -r requirements.txt

# .env dosyasi yoksa olustur
if [ ! -f "$BOT_DIR/.env" ]; then
    cp /root/bilalhuseyn/telegram-ai-bot/.env.example $BOT_DIR/.env
    echo "⚠️  $BOT_DIR/.env dosyasini duzenle ve API key'lerini gir!"
fi

# data dizini
mkdir -p $BOT_DIR/data

# Sahiplik ayarla
chown -R botuser:botuser $BOT_DIR

# Systemd servisi kur
cp /root/bilalhuseyn/telegram-ai-bot/deploy/telegram-ai-bot.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable telegram-ai-bot

echo ""
echo "✅ Kurulum tamamlandi!"
echo ""
echo "Sonraki adimlar:"
echo "1. nano $BOT_DIR/.env   → API key'lerini gir"
echo "2. su - botuser -c 'cd $BOT_DIR && source venv/bin/activate && python list_groups.py'"
echo "   → Grup ID'lerini bul ve group_listener.py'a ekle"
echo "3. systemctl start telegram-ai-bot"
echo "4. systemctl status telegram-ai-bot   → Durumu kontrol et"
echo "5. journalctl -u telegram-ai-bot -f   → Loglari izle"
