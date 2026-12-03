# SkyPort Residence · Kepez — tanıtım sitesi

Pınarlar Grup'un **SkyPort Residence** (Altınova, Kepez / Antalya) projesi için
etkileşimli tanıtım sitesi. Akış:

1. **Kule** — bina görseli üzerinde katın üstüne gelince kat bandı ışıklanır, etiket çıkar
   (kat, 1+1 Daire/Ofis, 45 m² net / 60 m² brüt, durum). Dokunmatikte sağdaki kat listesi.
2. **Cephe yakınlaşması** — seçilen kata kamera yaklaşır, bant yanar.
3. **3D daire planı** — izometrik plan, tıklanabilir oda noktaları, sağda daire paneli,
   fare ile hafif 3D eğim, iki plan görünümü.
4. **Oda görünümü** — noktaya tıklayınca plan o odaya zoom yapar ve tam ekran render açılır;
   ok tuşları / kaydırma ile odalar arasında geçiş.

Altında: proje istatistikleri, olanaklar, konum (mesafeler + harita), iletişim formu.

## Çalıştırma

Derleme yok; statik dosyalar.

```bash
cd skyport-kepez
python3 -m http.server 8000   # http://localhost:8000
```

Herhangi bir statik barındırmaya (Firebase Hosting, Cloud Storage, Netlify, Vercel,
cPanel) klasör olduğu gibi yüklenebilir.

## İçeriği güncelleme — `assets/js/data.js`

Tüm metin ve veriler tek dosyada:

| Alan | Ne işe yarar |
| --- | --- |
| `project` | ad, telefon, adres, harita sorgusu, `formEndpoint` |
| `unit` | daire tipi, m², `price` (boşsa "İletişime geçin") |
| `floors[]` | her katın `status` değeri (ör. "Satışta", "Satıldı", "Son 3 daire") |
| `plans[].hotspots` | plan üzerindeki oda noktaları (% koordinat) |
| `rooms[]` | oda adları, açıklamaları, görsel listeleri |
| `amenities`, `distances` | olanak kartları ve konum mesafeleri |

**Fiyat ve stok bilgisi kaynakta yok, uydurulmadı.** Satış ekibinin listesiyle doldurun.

### İletişim formu
`project.formEndpoint` boşken form gönderim yapmaz, kullanıcıyı telefona yönlendirir.
Formspree, Google Apps Script veya kendi API'nizin URL'sini yazınca JSON olarak POST eder.

### Kat bantları
`facade` alanındaki iki doğru (bantların sol ve sağ uçları) `tower-hero.webp`
(1600×1230) üzerine kalibre edildi. Görsel değişirse bu değerler yeniden ölçülmeli.

## Görseller

`assets/img/` içindeki renderlar pinarlar.com.tr proje sayfasından alınıp WebP'ye çevrildi;
`plan-iso*.webp` dosyalarının mavi arka planı kaldırıldı. Yayından önce müşteriden
orijinal yüksek çözünürlüklü dosyaları ve kullanım onayını alın.
