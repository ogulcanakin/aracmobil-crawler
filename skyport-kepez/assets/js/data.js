/*
 * SkyPort Residence — içerik ve yapılandırma
 * ------------------------------------------------------------
 * Bu dosyadaki her şey müşteriden gelecek güncel bilgiyle
 * değiştirilebilir. Kod (app.js) yalnızca bu veriyi okur.
 *
 * KAYNAK: pinarlar.com.tr/projeler/skyport-residence (Aralık 2026)
 * Fiyat ve stok bilgisi kaynakta yok; uydurulmadı. Satış ekibinden
 * gelen listeyle `floors[].status` / `unit.price` alanlarını doldurun.
 */
window.SKYPORT = {
  project: {
    name: "SkyPort",
    full: "SkyPort Residence",
    developer: "Pınarlar Grup",
    district: "Altınova · Kepez · Antalya",
    tagline: "Şehrin nabzı burada atıyor.",
    phone: "+90 242 230 30 30",
    phoneHref: "tel:+902422303030",
    address: "Gülveren, 3700. Sk. No:02, 07220 Kepez/Antalya",
    mapsQuery: "SkyPort Residence Altınova Kepez Antalya",
    // Form gönderimi için bir uç nokta (Formspree, Google Apps Script,
    // kendi API'niz vb.). Boş bırakılırsa form, telefon/WhatsApp'a yönlendirir.
    formEndpoint: ""
  },

  stats: [
    { value: "11", label: "Kat" },
    { value: "2", label: "Blok" },
    { value: "278", label: "Daire / Ofis" },
    { value: "4", label: "Dükkân" },
    { value: "275", label: "Araçlık Otopark" }
  ],

  // Tek daire tipi: 1+1, esnek kullanım (konut veya ofis)
  unit: {
    code: "Tip A",
    name: "1+1 Daire / Ofis",
    rooms: "1+1",
    net: 45,
    gross: 60,
    price: null, // ör. "4.950.000 ₺" — null ise "Fiyat için iletişime geçin" yazar
    description:
      "Kompakt ve fonksiyonel 1+1. Konut, home-office ya da ofis olarak kullanılabilir. Akıllı ev sistemi, klima ve fiber internet altyapısı hazır teslim edilir.",
    features: [
      "Akıllı ev sistemi (aydınlatma, ısıtma, güvenlik)",
      "Tüm birimlerde klima",
      "Yüksek hızlı fiber altyapı",
      "Ankastre mutfak seti",
      "Çelik kapı · duşakabin"
    ]
  },

  /*
   * Kule görseli (tower-hero.webp, 1600×1230) üzerindeki kat bantları.
   * Kat çizgisi i: sol uç (145, 423 + 52.7·i) → sağ uç (578, 193 + 70·i)
   * Kat n (1–10) üstte i = 8 − n, altta i = 9 − n çizgisi arasında kalır.
   * x0/x1: bandın yatayda kırpıldığı aralık (çatı / ön pavyon).
   */
  facade: {
    image: "assets/img/tower-hero.webp",
    width: 1600,
    height: 1230,
    left: { x: 145, y0: 423, dy: 52.7 },
    right: { x: 578, y0: 193, dy: 70 }
  },

  floors: [
    { n: 10, status: "Satışta", x0: 250 },
    { n: 9, status: "Satışta" },
    { n: 8, status: "Satışta" },
    { n: 7, status: "Satışta" },
    { n: 6, status: "Satışta" },
    { n: 5, status: "Satışta" },
    { n: 4, status: "Satışta" },
    { n: 3, status: "Satışta" },
    { n: 2, status: "Satışta" },
    { n: 1, status: "Satışta", x1: 455 },
    { n: 0, status: "Ticari", x1: 455, commercial: true }
  ],

  // İzometrik plan görünümleri ve oda noktaları (% koordinat, görsele göre)
  plans: [
    {
      id: "a",
      label: "Görünüm A",
      image: "assets/img/plan-iso.webp",
      ratio: 1191 / 1097,
      hotspots: [
        { room: "yatak", x: 32.8, y: 38.7 },
        { room: "banyo", x: 57.1, y: 17.0 },
        { room: "antre", x: 55.0, y: 33.4 },
        { room: "mutfak", x: 81.4, y: 40.3 },
        { room: "salon", x: 55.8, y: 68.3 }
      ]
    },
    {
      id: "b",
      label: "Görünüm B",
      image: "assets/img/plan-iso-2.webp",
      ratio: 1196 / 1105,
      hotspots: [
        { room: "yatak", x: 42.9, y: 61.9 },
        { room: "banyo", x: 24.3, y: 29.4 },
        { room: "antre", x: 35.7, y: 35.6 },
        { room: "mutfak", x: 60.0, y: 23.2 },
        { room: "salon", x: 74.3, y: 44.9 }
      ]
    }
  ],

  rooms: [
    {
      id: "salon",
      name: "Salon & Yemek",
      note: "Geniş cam cephe, yemek alanı ve oturma grubu tek akışta.",
      images: ["assets/img/living.webp", "assets/img/living-2.webp", "assets/img/living-3.webp"]
    },
    {
      id: "mutfak",
      name: "Açık Mutfak",
      note: "Ankastre set standart; salonla bütünleşik plan.",
      images: ["assets/img/kitchen.webp", "assets/img/kitchen-living.webp"]
    },
    {
      id: "yatak",
      name: "Yatak Odası",
      note: "Gömme dolap ve balkon bağlantılı yatak odası.",
      images: ["assets/img/bedroom.webp", "assets/img/bedroom-2.webp", "assets/img/bedroom-3.webp"]
    },
    {
      id: "banyo",
      name: "Banyo",
      note: "Duşakabin ve asma klozetli modern banyo.",
      images: ["assets/img/bath.webp", "assets/img/bath-2.webp"]
    },
    {
      id: "antre",
      name: "Antre",
      note: "Girişten salona açılan aydınlık hol.",
      images: ["assets/img/entry.webp"]
    }
  ],

  amenities: [
    { title: "Açık & Kapalı Havuz", text: "Yetişkin açık havuzu ve yıl boyu kullanılabilen kapalı havuz.", image: "assets/img/pool.webp" },
    { title: "Lobi & Resepsiyon", text: "Profesyonel karşılama, şifreli giriş ve 7/24 güvenlik.", image: "assets/img/lobby-3.webp" },
    { title: "Peyzaj & Teras", text: "Palmiyeli bahçe, ortak teraslar ve çocuk oyun alanı.", image: "assets/img/pool-tower.webp" }
  ],

  amenityList: [
    "Fitness salonu",
    "Kuru sauna",
    "Türk hamamı",
    "Vitamin bar",
    "248 m² toplantı odası",
    "11 EV şarj istasyonu",
    "275 araçlık kapalı otopark",
    "Jeneratör & su deposu",
    "Çocuk oyun alanı",
    "7/24 güvenlik · şifreli giriş"
  ],

  distances: [
    { place: "Deepo Antalya", d: "Yanıbaşında" },
    { place: "Mall of Antalya", d: "50 m" },
    { place: "Tramvay durağı", d: "100 m" },
    { place: "TED Koleji", d: "1,5 km" },
    { place: "Agora AVM", d: "1,6 km" },
    { place: "Metro & IKEA", d: "2 km" },
    { place: "Antalya Havalimanı", d: "3 km" },
    { place: "Lara Plajı", d: "12 km" }
  ]
};
