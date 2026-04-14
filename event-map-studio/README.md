# Event Map Studio

Açık hava / indoor event'leriniz için **gerçek zamanlı 2D ve 3D event map planlama** aracı. Event agency ekibinizi aynı workspace'e davet edip Figma tarzı **canlı yorumlar** eklemelerini sağlar.

- **2D harita:** Kuşbakışı yerleşim planı (sahne, bar, stand, pist, etiketler)
- **3D görünüm:** Aynı alanın 3B modeli (kutu, silindir, çadır-koni, platform)
- **Gerçek zamanlı işbirliği:** Socket.IO üzerinden anlık senkron; kim bağlı gösterilir
- **Yorumlar:** 2D ve 3D üzerinde tıklayarak yorum pin'i bırak, yanıtla, çöz
- **Self-hosted:** Tek komutla VPS'e Docker ile kurulur, JSON dosyasında saklanır

---

## Hızlı Başlangıç (yerel)

```bash
cd event-map-studio
npm install
npm start
```

Ardından tarayıcıdan: http://localhost:3000

- Ana sayfada **"Yeni workspace oluştur"** → event adı gir → oluştur.
- Açılan workspace sayfasında sağ üstteki **"Davet linkini kopyala"** butonundan linki al.
- Linki event agency ekibine gönder; aynı anda 2D ve 3D harita üzerinde çalışabilirler.

---

## Kullanım

### 2D Harita
- Sol panelden araç seç (Dikdörtgen / Daire / Etiket / Yorum)
- Canvas'a tıkla → nesne yerleşir
- **Seç / Taşı** modunda nesneyi sürükle, köşelerden boyutlandır, döndür
- **Yorum Ekle** modunda tıkladığın yere yorum pin'i bırakılır

### 3D Görünüm
- Üstteki sekmelerden **3D Görünüm**'e geç
- Kamera kontrolleri: sol tık + sürükle → döndür, sağ tık → pan, scroll → zoom (OrbitControls)
- Araç seç → zemin üzerine tıklayarak nesne bırak
- Nesneye tıklayarak seç → TransformControls ile taşı
- Yorum pin'lerine tıkla → sağdaki yorum paneli highlight yapar

### Yorumlar
- Sağ sidebar tüm yorumları listeler (2D/3D etiketli)
- Her yoruma yanıt yazabilir, "Çözüldü" olarak işaretleyebilir, silebilirsin
- Tüm değişiklikler bağlı herkese anında yayılır

---

## VPS'e Kurulum

### Seçenek 1: Docker Compose (önerilen)

Bir VPS'te (Ubuntu/Debian) Docker + Compose kur:

```bash
# Docker kur (örnek)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

Projeyi VPS'e çek ve ayağa kaldır:

```bash
git clone https://github.com/bilalhuseyn/bilalhuseyn.git
cd bilalhuseyn/event-map-studio
docker compose up -d --build
```

Uygulama artık `http://<vps-ip>:3000` adresinde çalışıyor. Veriler `./data/db.json` dosyasında tutulur ve container yeniden başlatmalarında korunur.

### Seçenek 2: systemd (Docker'sız)

```bash
# VPS üzerinde
sudo apt update && sudo apt install -y nodejs npm
git clone https://github.com/bilalhuseyn/bilalhuseyn.git
cd bilalhuseyn/event-map-studio
npm install --omit=dev
```

`/etc/systemd/system/event-map-studio.service`:

```ini
[Unit]
Description=Event Map Studio
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/youruser/bilalhuseyn/event-map-studio
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/node server.js
Restart=always
User=youruser

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now event-map-studio
sudo systemctl status event-map-studio
```

### Nginx + HTTPS (önerilen)

Websocket (Socket.IO) için upgrade header'ları şart:

```nginx
server {
    listen 80;
    server_name event.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
    }
}
```

Sonra Let's Encrypt:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d event.example.com
```

---

## Veri Modeli

Tek bir JSON dosyası (`data/db.json`) şu yapıyı tutar:

```jsonc
{
  "workspaces": {
    "ws_abc123": {
      "id": "ws_abc123",
      "name": "Açık Hava Festivali",
      "inviteToken": "<gizli>",
      "createdAt": 1712920000000,
      "objects2d": [
        { "id": "obj_...", "type": "rect", "x": 120, "y": 80, "w": 100, "h": 60, "color": "#f59e0b", "label": "Ana Sahne", "rotation": 0 }
      ],
      "objects3d": [
        { "id": "obj_...", "type": "box", "x": 0, "y": 2, "z": 0, "w": 6, "h": 4, "d": 6, "color": "#f59e0b", "label": "Ana Sahne", "rotation": 0 }
      ],
      "comments": [
        {
          "id": "cmt_...", "view": "2d", "x": 120, "y": 80,
          "author": "Bilal", "color": "#22d3ee",
          "text": "Sahneyi 2m sağa al", "resolved": false,
          "replies": [ { "id": "rpl_...", "author": "Agency", "text": "Tamamdır" } ]
        }
      ],
      "settings": { "groundWidth": 80, "groundDepth": 60, "groundColor": "#1f2937" }
    }
  }
}
```

Yedeklemek için: `data/db.json` dosyasını bir yere kopyala. Geri yüklemek için: yerine yaz ve servisi yeniden başlat.

---

## Socket.IO Protokolü

Tüm mesajlar bir `workspaceId` + `inviteToken` doğrulamasından sonra o workspace'in Socket.IO odasında yayılır.

| Event             | Yön          | Payload |
|-------------------|--------------|---------|
| `join`            | client → srv | `{ workspaceId, token, name, color }` (ack: `{ ok, state, you }`) |
| `presence`        | srv → client | `Array<User>` |
| `object:add`      | çift yönlü   | `{ view: '2d'\|'3d', object }` |
| `object:update`   | çift yönlü   | `{ view, object }` |
| `object:delete`   | çift yönlü   | `{ view, id }` |
| `comment:add`     | çift yönlü   | `{ comment: { view, x, y, z?, text } }` |
| `comment:reply`   | çift yönlü   | `{ commentId, text }` / `{ commentId, reply }` |
| `comment:resolve` | client → srv | `{ commentId, resolved }` |
| `comment:delete`  | çift yönlü   | `{ commentId }` |
| `settings:update` | çift yönlü   | `{ settings }` |

---

## Güvenlik Notları

- Workspace erişimi **invite token** ile kontrol edilir (URL'de geçer). Linki güvendiğiniz kişilerle paylaşın.
- Prod kullanımda mutlaka HTTPS + reverse proxy kullanın.
- Token'ı kaybederseniz workspace'e erişimi geri kazanmak için VPS'te `data/db.json` içinden okuyabilirsiniz.
- Gelişmiş kullanım için kullanıcı hesapları (login), role-based permission veya farklı storage (SQLite/Postgres) eklenebilir.

---

## Geliştirme İpuçları

- Frontend Konva (2D) ve Three.js (3D) kütüphanelerini CDN'den yükler, backend'e ek yük binmez.
- Sunucu değişikliklerinden sonra `node server.js` yeniden başlat; istersen `nodemon` ekleyebilirsin.
- Tüm durum `data/db.json` içinde olduğundan, sıfırdan başlamak için dosyayı sil ya da `"workspaces": {}` yap.

## Lisans

MIT
