# AraçMobil — Araç İlanı Veri Pipeline'ı

Türkiye'nin iki büyük ikinci el araç platformundan ilan ve varyant verisi toplayan,
kaynak sunucuyu yormayacak şekilde tasarlanmış veri pipeline'ı.
[AraçMobil](https://apps.apple.com/tr/app/id6783493267) uygulamasını besler.

## Problem

İkinci el araç ilanları farklı platformlara dağılmış durumda ve her platform kendi
marka/model/varyant taksonomisini kullanıyor. Tek bir aramada tüm pazarı
gösterebilmek için iki şey gerekiyordu:

* İki ayrı taksonomiyi ortak bir şemada eşlemek (3.650 + 4.793 varyant)
* Kaynaklardan sürekli ve kesintisiz veri çekmek

## Mimari

```
Kaynak Platformlar
       |
       v
Crawler Katmanı      -- istek tempolama + oturum yönetimi
       |
       v
Varyant Eşleme       -- 8.400+ varyantın normalize edilmesi
       |
       v
Supabase (Postgres)  -- pg_cron ile zamanlanmış çalışma
       |
       v
React Native / Expo istemci
```

## Sürdürülebilir Veri Toplama

Kaynak platformlar hız bazlı trafik sınırlaması uyguluyor. Çözüm ölçeklendirme
değil, **tempo kontrolü** oldu:

* İstekler arasında minimum bekleme süresi zorunlu tutuldu
* Paralel istek yerine seri akış — throughput'tan ödün verilip süreklilik kazanıldı
* Oturum durumu istekler arası korunuyor
* Hata durumunda üstel geri çekilme (exponential backoff)

Sonuç: kaynağı yormayan, kesintisiz bir veri akışı.

## Varyant Eşleme

İki platformun taksonomileri birebir örtüşmüyor. Yaklaşım:

* Normalize edilmiş anahtarlar üzerinden otomatik eşleme
* Belirsiz kalan kayıtlar ayrı bir inceleme kuyruğuna alınıyor
* Hatalı eşleme yerine "eşleşmedi" tercih ediliyor — veri kalitesi kapsamdan önce gelir

## Öğrendiklerim

* Veri toplamada asıl problem teknik değil, **davranışsal**. Hızlı gitmeye çalışmak
  yavaşlatır; sabırlı gitmek hızlandırır.
* Varyant eşlemede %100 otomatik eşleşme mümkün değil. Belirsizleri elle çözmek,
  yanlış eşlemekten iyidir.
* Zamanlanmış işleri uygulama sunucusunda değil veritabanında (pg_cron) tutmak,
  deploy'dan bağımsız çalışmasını sağladı.

## Teknolojiler

TypeScript · Node.js · Supabase (Postgres, Edge Functions, pg_cron) · React Native · Expo

## Kurulum

```bash
npm install
cp .env.example .env   # kendi anahtarlarını gir
npm run crawl
```

## Not

Bu depo, [AraçMobil](https://apps.apple.com/tr/app/id6783493267) uygulamasının veri
toplama katmanını belgeler. Kod aktarımı devam ediyor.
