# 0002. İçerik repoda markdown, Notion sadece editör

- **Durum:** Kabul edildi
- **Tarih:** 2026-10-17 (sonradan yazıldı: 2026-12-12)

## Bağlam
Site; knowledge sayfaları, "today i learned" notları ve bir collection (fotoğraf/video) gösteriyor. Bu içeriği doğrudan repoda dosya olarak yazmak fazla zahmetliydi; yazmak zaten Notion'da yapılıyordu. Öte yandan içeriğin tamamen Notion'a bağımlı olması da istenmiyordu: ileride (v2) kendi admin paneline geçme planı var.

## Değerlendirilen seçenekler
- **İçeriği HTML'in içine yazmak:** en basit, ama her değişiklik kod değişikliği demek.
- **Siteyi her ziyarette Notion API'den beslemek:** içerik anında güncel, ama Notion token'ı tarayıcıda açığa çıkar ya da bir backend gerekir; Notion çökerse site de çöker.
- **Notion'dan repoya periyodik senkron:** Notion editör olarak kalır, ama asıl kaynak repodaki markdown dosyalarıdır.

## Karar
İçerik Notion'da yazılır. `scripts/notion_sync.py`, GitHub Actions ile 15 dakikada bir çalışır ve yayınlanmak üzere işaretlenmiş sayfaları markdown olarak repoya yazar:
- Knowledge DB: `Status = Published` → `knowledge/`
- Feed DB: `Status = Sended` ve Topic'e göre → `til/` (Engineering = teknik, diğerleri = kişisel)
- Collection DB: `Status = Sended` → `collection/`

Yazıların içindeki resimler repoya indirilir, çünkü Notion'ın dosya linkleri bir süre sonra geçersiz oluyor. Collection'daki fotoğraf ve videolar ise repoya girmez; Drive/YouTube linki olarak durur.

## Sonuçlar
- **İyi:** yazmak kolay (Notion); site Notion'dan bağımsız çalışıyor; içerik düz markdown olduğu için v2'de Decap/Sveltia/Tina gibi bir editöre geçiş kolay. Sadece işaretlenen sayfalar çıkıyor, gerisi gizli kalıyor.
- **Bedeli:**
  - Bot doğrudan `main`'e commit atıyor (2026-12-12 itibarıyla 44 commit'in 20'si bot). Yerel kopya sürekli geride kalıyor, geçmiş kalabalık.
  - Polling: bir değişikliğin siteye çıkması 15 dakikayı (GitHub geciktirirse daha fazlasını) bulabiliyor.
  - Resimler git geçmişinde kalıcı; silinen bir yazının resimleri de geçmişte durmaya devam ediyor.
  - Notion'da bir alanın tipini değiştirmek senkronu bozabiliyor (2026-11-01'de Topic multi-select → select değişikliği bütün TIL notlarını sildirdi; düzeltildi ve koruma eklendi).
- **Ne zaman yeniden bakılır:** v2 admin paneline geçildiğinde; ya da bot commit'leri ve repo boyutu sorun olmaya başladığında.

## Embedded karşılığı
- **İçerik/kod ayrımı:** kalibrasyon ve konfigürasyon verisini firmware'den ayrı bir flash bölümünde tutmak gibi. Veriyi değiştirmek için firmware'i yeniden derlemen gerekmiyor.
- **Notion = editör:** PC'de çalışan bir konfigürasyon aracının bir config dosyası üretmesi ve cihazın sadece o dosyayı okuması gibi. Cihaz aracın kendisine bağımlı değil.
- **15 dakikalık senkron = polling.** Notion bir değişiklik olduğunda haber verseydi (webhook), bu interrupt'a geçmek gibi olurdu.
- **Published/Sended alanı:** bir kayıttaki "geçerli" bayrağı gibi; bayrak kalkmadıkça veri kullanılmaz.
