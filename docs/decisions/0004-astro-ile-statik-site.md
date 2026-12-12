# 0004. Arayüzü Astro ile statik siteye taşı

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-12 (önerildi ve aynı gün kabul edildi)

## Bağlam
Arayüz şu an elle yazılmış iki büyük dosya:
- `portfolio.html` (yaklaşık 1.200 satır): yönlendirme, sekmeler, markdown çizimi, veri yükleme hepsi içinde.
- `index.html` (yaklaşık 600 satır): terminal.

Sorunlar:
1. **Her şey tek bir adres altında.** Sayfalar `portfolio.html#til` gibi hash linklerle açılıyor; tek bir yazının kendine ait adresi yok. Google neredeyse boş bir sayfa görüyor, paylaşılan linklerin önizlemesi hep ana sayfa.
2. **Sayfalar ziyaretçinin tarayıcısında oluşturuluyor:** her ziyarette index.json ve markdown indirilip JavaScript ile HTML'e çevriliyor.
3. **İçerik koda gömülü:** brief, "now" listesi, CV ve linkler JavaScript içinde. Bu, 0002'deki "içerik kodda olmaz" ilkesine aykırı. Terminal de aynı metinlerin elle tutulan kopyalarını taşıyor.
4. Her yeni özellik bu iki dosyayı büyütüp kırılganlaştırıyor (terminalin `cd` hatası böyle çıkmıştı).

## Değerlendirilen seçenekler
- **Olduğu gibi devam:** iş yok, ama yukarıdaki sorunlar büyüyerek sürer.
- **Hugo:** çok hızlı, tek bir program. Şablon dili (Go templates) alışılmadık; interaktif parçalar (terminal) için zayıf.
- **Eleventy (11ty):** basit ve esnek, markdown için iyi. İnteraktif parçalar elle yönetilir.
- **Astro:** markdown klasörlerini "content collection" olarak okur, build anında her yazı için gerçek bir HTML sayfası üretir, varsayılan olarak tarayıcıya JavaScript göndermez; sadece gereken parçalar (terminal, tema düğmesi) interaktif "ada" (island) olur.
- **Next.js:** güçlü (Lee Robinson'ın sitesi), ama sunucu tarafı özellikleri bu site için gereğinden fazla ve GitHub Pages'te çoğu kullanılamaz.

## Karar
Arayüz Astro'ya taşınır. Değişmeyenler: `knowledge/`, `til/`, `collection/` klasörleri, Notion senkronu, GitHub Pages ve domain.

Adres yapısı (ilk sürüm):
- `/` terminal (değişmedi)
- `/hello`, `/hello/autobiography`
- `/stl`, `/stl/til`, `/records`
- `/til/<slug>`: notun bulunduğu liste, o not açık halde

Görünüm mevcut tasarımla aynı kalır; tasarım değişikliği bu kararın parçası değil. Tek bilinçli fark TIL listesi: numara sütunu, tarih ve üzerine gelince arka plan (site sahibinin isteği).

**Aynı sayfada açılma korunur.** Bir nota tıklayınca sayfa yenilenmez: küçük bir script notun sayfasını arka planda indirir, satırın altına yerleştirir ve adres çubuğunu `/til/<slug>` yapar. Script çalışmazsa link normal şekilde o sayfaya gider; sonuç yine "liste + açık not" olur. Buna *progressive enhancement* deniyor: temel her zaman çalışır, JavaScript sadece hızlandırır.

Elle yazılan metinler (brief, CV, now listesi, linkler) ayrı veri dosyalarına taşınır; terminal de UI da aynı dosyalardan okur.

## Sonuçlar
- **İyi:** her yazının gerçek bir adresi ve önizlemesi olur, Google içeriği görür; sayfalar önceden hazır olduğu için hızlı açılır; kod parçalara (component) bölünür; içerik ile kod ayrımı tamamlanır.
- **Bedeli:** deploy'a bir build adımı (Node.js, npm) eklenir; Astro'yu öğrenme süresi; mevcut tasarımı ve terminali taşıma işi.
- **Ne zaman yeniden bakılır:** site bir backend gerektirdiğinde (Astro bunu da destekliyor, ama barındırma kararı 0003 ile birlikte yeniden düşünülmeli).

## Açık sorular (cevaplandı)
- Ana sayfa terminal mi kalsın, UI mı olsun? → **Terminal kalır**, UI `/hello`'da.
- Eski `portfolio.html#...` linkleri yeni adreslere yönlendirilsin mi? → **Evet**, bkz. 0005.
- Front matter şeması → `src/content.config.ts` içinde (technical, personal, date, edited, notion).

## Embedded karşılığı
- **Statik site üretimi = derleme zamanı hesaplama.** Bir tabloyu her açılışta çalışma anında hesaplamak yerine `constexpr` ile ya da derleme sırasında bir lookup table olarak üretmek gibi. Şu anki site her ziyarette aynı işi tarayıcıda tekrar yapıyor; Astro bu işi bir kere, build sırasında yapıyor.
- **Tarayıcıda oluşturma = her boot'ta bir scripti yorumlamak.** Çalışıyor, ama yavaş ve dışarıdan bakan (Google) ne olacağını göremiyor.
- **Aynı sayfada açılma = cache.** Gerçek sayfa ana bellek gibi her zaman doğru cevabı verir; script önündeki cache gibi sadece hızlandırır. Cache olmasa da sistem doğru çalışır.
- **Island'lar:** sistemin çoğu sabit ROM tablosu, sadece birkaç parça ISR ile canlı. Sayfanın çoğu düz HTML, sadece terminal ve tema düğmesi JavaScript ile çalışıyor.
- **Component'lere bölmek:** tek bir `main.c` yerine sürücü, servis ve uygulama katmanlarına ayrılmış modüller.
