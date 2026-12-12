# 0005. Astro'ya kademeli geçiş: eski sayfalar public/ altında yaşamaya devam eder

- **Durum:** Tamamlandı
- **Tarih:** 2026-12-12 (aynı gün tamamlandı, #20)

## Bağlam
0004 ile arayüzün Astro'ya taşınmasına karar verildi. Ama bütün bölümleri (hello world, stl, records, pickups, cv, say-hello, knowledge, collection, terminal) tek seferde taşımak büyük bir iş ve tek seferde yayına almak riskli. Bir şey bozulursa neyin bozduğunu bulmak zorlaşır.

## Değerlendirilen seçenekler
- **Hepsini bitirip tek seferde geçmek ("big bang"):** sonunda temiz bir yapı, ama haftalarca yayına çıkamayan bir branch ve büyük bir risk.
- **Bölüm bölüm geçmek:** her adım küçük ve kendi başına yayına alınabilir. Bir süre eski ve yeni sayfalar yan yana yaşar.

## Karar
Bölüm bölüm geçilir.
- Eski elle yazılmış sayfalar (`index.html` terminal, `portfolio.html`, `style.css`, `cv.html`) `public/` klasörüne taşındı. Astro bu klasörü build sırasında olduğu gibi kopyalar.
- İlk sürümde taşınanlar: hello world (`/hello`), stl → core ve today i learned (`/stl`, `/stl/til`), records → today i learned (`/records`), tek not sayfaları (`/til/<slug>`).
- `portfolio.html` içine küçük bir yönlendirme eklendi: taşınan bölümlerin eski linkleri (`#hello`, `#stl`, `#til`, `#records`, `#core`) ve sekmeleri yeni adreslere gider. Taşınmayanlar (`#knowledge`, `#collection`, `#pickups`, `#cv`, `#say-hello`) eski sayfada çalışmaya devam eder.
- Terminal ana sayfada kalır. Terminaldeki komutlar eski linkleri açtığı için yönlendirme sayesinde kendiliğinden yeni sayfalara gider.
- Yeni sayfalar stil için `public/style.css`'i doğrudan kullanır; kopya yok, iki taraf aynı dosyadan beslenir.
- Deploy (`static.yml`): indeksler → `npm run build` → içerik klasörleri (`knowledge/`, `til/`, `collection/`) `dist/`'e kopyalanır (terminal ve portfolio.html onları tarayıcıda okuyor) → `dist/` yayınlanır.

## Sonuçlar
- **İyi:** her adım küçük ve geri alınabilir; site hiçbir an yarım kalmaz; eski linkler kırılmaz.
- **Bedeli:** geçiş bitene kadar iki sistem yan yana: eski sayfadaki bazı metinler (brief gibi) hem `portfolio.html`'de hem `src/data/`'da duruyor. Geçiş bitince `portfolio.html` silinecek.
- **Ne zaman yeniden bakılır:** son bölüm de taşındığında `public/portfolio.html` ve yönlendirme kaldırılır, bu ADR "Tamamlandı" notu alır.

## Embedded karşılığı
Bu yöntemin yazılımdaki adı *strangler fig* (boğan incir): yeni sistem eskinin etrafında büyür, eskiyi parça parça devralır, sonunda eski tamamen kaldırılır.
Embedded'daki benzeri, eski bir firmware'i bir kerede yeniden yazmak yerine modül modül değiştirmek: aynı HAL arayüzünün arkasında önce UART sürücüsü yenilenir, sistem çalışmaya devam eder, sonra SPI, sonra diğerleri. Yönlendirme scripti de bu arayüz katmanı gibi: dışarıdan gelen çağrı (eski link) aynı kalır, arkada hangi modülün cevap vereceğine o karar verir.

## Tamamlanma (2026-12-12, #20)
Kalan bölümler de taşındı: cv (`/cv`, `/cv/detailed`), stl → knowledge (`/stl/knowledge`, her sayfa `/knowledge/<adres>`), records → collection (`/records/collection`), pickups (`/pickups`, `/pickups/links`), say-hello (`/say-hello`).
- `portfolio.html` artık sadece küçük bir yönlendirme sayfası: eski `portfolio.html#...` linkleri doğru yeni adrese gider.
- Terminal komutları doğrudan yeni adresleri açıyor.
- Knowledge metinleri ve formülleri (KaTeX) artık build sırasında üretiliyor; eski sayfa bunun için tarayıcıda dış bir sunucudan (jsDelivr) kütüphane indiriyordu, bu bağımlılık kalktı.
- Görünüm birebir aynı: yeni sayfalar eski sayfayla 1440px genişlikte piksel piksel karşılaştırıldı.
