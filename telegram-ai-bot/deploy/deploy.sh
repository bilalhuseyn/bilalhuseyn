#!/bin/bash
# Hizli deploy/guncelleme scripti
# VPS'te zaten kurulum yapildiysa, kod guncellemek icin kullan

set -e

BOT_DIR="/home/botuser/telegram-ai-bot"

echo "📦 Kod guncelleniyor..."

# Repo'dan son kodu cek
cd /root/bilalhuseyn
git pull origin claude/eloquent-brown-BILT6

# Dosyalari kopyala
cp telegram-ai-bot/*.py $BOT_DIR/
cp telegram-ai-bot/requirements.txt $BOT_DIR/

# Bagimliliklari guncelle
cd $BOT_DIR
sudo -u botuser bash -c "source venv/bin/activate && pip install -r requirements.txt"

# Sahiplik
chown -R botuser:botuser $BOT_DIR

# Servisi yeniden baslat
systemctl restart telegram-ai-bot

echo "✅ Deploy tamamlandi!"
echo "📋 Durum: systemctl status telegram-ai-bot"
