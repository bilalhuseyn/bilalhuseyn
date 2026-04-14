// Open-air event asset catalog. Each asset maps to both a 2D shape (rect/circle)
// and a 3D geometry (box/cylinder/cone/plane) so it can be placed on either canvas.
//
// d2 is 2D representation (in Konva px):
//   { type: 'rect', w, h }  or  { type: 'circle', r }
// d3 is 3D representation (in Three.js world units):
//   { type: 'box', w, h, d, y }
//   { type: 'cylinder', r, h, y }
//   { type: 'cone', r, h, y }
//   { type: 'plane', w, d, y }

window.ASSET_CATEGORIES = [
  {
    name: 'Sahne & Performans',
    assets: [
      { id: 'main-stage', name: 'Ana Sahne', color: '#f59e0b',
        d2: { type: 'rect', w: 160, h: 70 },
        d3: { type: 'box', w: 16, h: 5, d: 8, y: 2.5 } },
      { id: 'side-stage', name: 'Yan Sahne', color: '#fb923c',
        d2: { type: 'rect', w: 100, h: 50 },
        d3: { type: 'box', w: 10, h: 3.5, d: 6, y: 1.75 } },
      { id: 'dj-booth', name: 'DJ Kabini', color: '#a855f7',
        d2: { type: 'rect', w: 60, h: 40 },
        d3: { type: 'box', w: 5, h: 2.5, d: 3, y: 1.25 } },
      { id: 'led-screen', name: 'LED Ekran', color: '#22d3ee',
        d2: { type: 'rect', w: 90, h: 14 },
        d3: { type: 'box', w: 9, h: 4.5, d: 0.4, y: 2.25 } },
      { id: 'speaker-tower', name: 'Hoparlör Kulesi', color: '#64748b',
        d2: { type: 'circle', r: 12 },
        d3: { type: 'cylinder', r: 1, h: 5, y: 2.5 } },
      { id: 'light-tower', name: 'Işık Kulesi', color: '#facc15',
        d2: { type: 'circle', r: 10 },
        d3: { type: 'cylinder', r: 0.8, h: 8, y: 4 } },
      { id: 'backstage', name: 'Backstage', color: '#6b7280',
        d2: { type: 'rect', w: 110, h: 60 },
        d3: { type: 'box', w: 11, h: 3.2, d: 6, y: 1.6 } }
    ]
  },
  {
    name: 'Yeme & İçme',
    assets: [
      { id: 'food-truck', name: 'Food Truck', color: '#ef4444',
        d2: { type: 'rect', w: 70, h: 30 },
        d3: { type: 'box', w: 6, h: 2.8, d: 2.5, y: 1.4 } },
      { id: 'bar', name: 'Bar', color: '#f97316',
        d2: { type: 'rect', w: 90, h: 22 },
        d3: { type: 'box', w: 9, h: 1.3, d: 2, y: 0.65 } },
      { id: 'cocktail-bar', name: 'Cocktail Bar', color: '#fb7185',
        d2: { type: 'circle', r: 30 },
        d3: { type: 'cylinder', r: 3, h: 1.3, y: 0.65 } },
      { id: 'coffee-stand', name: 'Kahve Standı', color: '#92400e',
        d2: { type: 'rect', w: 40, h: 25 },
        d3: { type: 'box', w: 4, h: 2.5, d: 2.5, y: 1.25 } },
      { id: 'dining-area', name: 'Yemek Alanı', color: '#d97706',
        d2: { type: 'rect', w: 140, h: 80 },
        d3: { type: 'plane', w: 14, d: 8, y: 0.08 } },
      { id: 'picnic-table', name: 'Piknik Masası', color: '#c2410c',
        d2: { type: 'rect', w: 26, h: 14 },
        d3: { type: 'box', w: 2.6, h: 0.9, d: 1.4, y: 0.45 } }
    ]
  },
  {
    name: 'Olanaklar',
    assets: [
      { id: 'toilet', name: 'WC Kabini', color: '#3b82f6',
        d2: { type: 'rect', w: 20, h: 20 },
        d3: { type: 'box', w: 1.5, h: 2.5, d: 1.5, y: 1.25 } },
      { id: 'first-aid', name: 'İlk Yardım', color: '#dc2626',
        d2: { type: 'rect', w: 40, h: 30 },
        d3: { type: 'box', w: 4, h: 2.8, d: 3, y: 1.4 } },
      { id: 'info-desk', name: 'Bilgi Masası', color: '#0ea5e9',
        d2: { type: 'rect', w: 40, h: 20 },
        d3: { type: 'box', w: 4, h: 2.2, d: 2, y: 1.1 } },
      { id: 'ticket-booth', name: 'Bilet Gişesi', color: '#10b981',
        d2: { type: 'rect', w: 25, h: 25 },
        d3: { type: 'box', w: 2, h: 2.5, d: 2, y: 1.25 } },
      { id: 'gate', name: 'Giriş Kapısı', color: '#14b8a6',
        d2: { type: 'rect', w: 60, h: 10 },
        d3: { type: 'box', w: 6, h: 3, d: 0.4, y: 1.5 } },
      { id: 'security', name: 'Güvenlik Noktası', color: '#1f2937',
        d2: { type: 'circle', r: 14 },
        d3: { type: 'cylinder', r: 1.2, h: 2.5, y: 1.25 } },
      { id: 'lost-found', name: 'Kayıp Eşya', color: '#8b5cf6',
        d2: { type: 'rect', w: 28, h: 20 },
        d3: { type: 'box', w: 2.5, h: 2.3, d: 2, y: 1.15 } }
    ]
  },
  {
    name: 'İzleyici Alanları',
    assets: [
      { id: 'crowd-zone', name: 'İzleyici Alanı', color: '#fbbf24',
        d2: { type: 'rect', w: 220, h: 130 },
        d3: { type: 'plane', w: 22, d: 14, y: 0.05 } },
      { id: 'vip-zone', name: 'VIP Alanı', color: '#eab308',
        d2: { type: 'rect', w: 100, h: 70 },
        d3: { type: 'plane', w: 10, d: 7, y: 0.06 } },
      { id: 'dance-floor', name: 'Dans Pisti', color: '#e11d48',
        d2: { type: 'rect', w: 120, h: 80 },
        d3: { type: 'plane', w: 12, d: 8, y: 0.08 } },
      { id: 'seating', name: 'Oturma Alanı', color: '#0f766e',
        d2: { type: 'rect', w: 110, h: 60 },
        d3: { type: 'plane', w: 11, d: 6, y: 0.05 } },
      { id: 'kids-zone', name: 'Çocuk Alanı', color: '#f472b6',
        d2: { type: 'rect', w: 90, h: 70 },
        d3: { type: 'plane', w: 9, d: 7, y: 0.05 } }
    ]
  },
  {
    name: 'Yapısal',
    assets: [
      { id: 'small-tent', name: 'Küçük Çadır', color: '#a3e635',
        d2: { type: 'circle', r: 20 },
        d3: { type: 'cone', r: 3, h: 4, y: 2 } },
      { id: 'big-tent', name: 'Büyük Çadır', color: '#84cc16',
        d2: { type: 'circle', r: 36 },
        d3: { type: 'cone', r: 6, h: 8, y: 4 } },
      { id: 'pavilion', name: 'Pavilion', color: '#65a30d',
        d2: { type: 'rect', w: 80, h: 80 },
        d3: { type: 'box', w: 8, h: 4, d: 8, y: 2 } },
      { id: 'fence', name: 'Çit / Bariyer', color: '#475569',
        d2: { type: 'rect', w: 80, h: 6 },
        d3: { type: 'box', w: 8, h: 1.5, d: 0.2, y: 0.75 } },
      { id: 'generator', name: 'Jeneratör', color: '#0f172a',
        d2: { type: 'rect', w: 25, h: 15 },
        d3: { type: 'box', w: 2.5, h: 1.5, d: 1.5, y: 0.75 } },
      { id: 'cable-run', name: 'Kablo Yolu', color: '#27272a',
        d2: { type: 'rect', w: 100, h: 4 },
        d3: { type: 'box', w: 10, h: 0.2, d: 0.4, y: 0.1 } }
    ]
  },
  {
    name: 'Dekor & Doğa',
    assets: [
      { id: 'tree', name: 'Ağaç', color: '#16a34a',
        d2: { type: 'circle', r: 18 },
        d3: { type: 'cone', r: 2, h: 5, y: 2.5 } },
      { id: 'bush', name: 'Çalı', color: '#22c55e',
        d2: { type: 'circle', r: 10 },
        d3: { type: 'cylinder', r: 1.2, h: 1.2, y: 0.6 } },
      { id: 'flower-bed', name: 'Çiçek Tarhı', color: '#ec4899',
        d2: { type: 'rect', w: 40, h: 12 },
        d3: { type: 'box', w: 4, h: 0.4, d: 1.2, y: 0.2 } },
      { id: 'trash', name: 'Çöp Kutusu', color: '#525252',
        d2: { type: 'circle', r: 6 },
        d3: { type: 'cylinder', r: 0.5, h: 1, y: 0.5 } },
      { id: 'banner', name: 'Afiş / Banner', color: '#f43f5e',
        d2: { type: 'rect', w: 60, h: 6 },
        d3: { type: 'box', w: 6, h: 2, d: 0.2, y: 2 } }
    ]
  },
  {
    name: 'Ulaşım & Park',
    assets: [
      { id: 'parking', name: 'Otopark', color: '#374151',
        d2: { type: 'rect', w: 200, h: 110 },
        d3: { type: 'plane', w: 20, d: 12, y: 0.05 } },
      { id: 'shuttle-stop', name: 'Shuttle Durağı', color: '#4b5563',
        d2: { type: 'rect', w: 50, h: 14 },
        d3: { type: 'box', w: 5, h: 2.5, d: 1.2, y: 1.25 } },
      { id: 'bike-rack', name: 'Bisiklet Park', color: '#059669',
        d2: { type: 'rect', w: 40, h: 8 },
        d3: { type: 'box', w: 4, h: 0.8, d: 0.6, y: 0.4 } },
      { id: 'taxi-drop', name: 'Taksi İniş', color: '#eab308',
        d2: { type: 'rect', w: 60, h: 16 },
        d3: { type: 'plane', w: 6, d: 2, y: 0.06 } }
    ]
  }
];

window.findAssetById = function (id) {
  for (const cat of window.ASSET_CATEGORIES) {
    const a = cat.assets.find((x) => x.id === id);
    if (a) return a;
  }
  return null;
};
