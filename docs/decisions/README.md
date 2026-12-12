# Mimari kararlar (ADR)

Bu klasör, sitenin mimarisiyle ilgili kararları tutar. Her karar kısa bir belgedir: **ADR** (Architecture Decision Record).

Amaç iki tane:
1. Altı ay sonra "bunu neden böyle yapmıştık?" sorusunun cevabı burada olsun.
2. Her karar yazılırken bir şey öğrenilsin. Bu yüzden her ADR'da bir **Embedded karşılığı** bölümü var.

## Nasıl kullanılır
- Yeni karar = `0000-sablon.md` dosyasını kopyala, sıradaki numarayı ver: `0006-kisa-baslik.md`.
- Bir karar yazıldıktan sonra **silinmez ve üzerine yazılmaz**. Fikir değişirse yeni bir ADR açılır, eskisinin durumu `Yerine geçti: 00XX` yapılır. Geçmiş, kararın kendisi kadar değerlidir.
- Durumlar: `Önerildi` → `Kabul edildi` / `Reddedildi` → (ileride) `Yerine geçti`.

## Kararlar
| # | Başlık | Durum |
|---|---|---|
| [0001](0001-mimari-kararlari-kaydet.md) | Mimari kararları ADR olarak kaydet | Kabul edildi |
| [0002](0002-icerik-markdown-notion-editor.md) | İçerik repoda markdown, Notion sadece editör | Kabul edildi |
| [0003](0003-github-pages-ve-cloudflare-domain.md) | GitHub Pages + Cloudflare'de domain | Kabul edildi |
| [0004](0004-astro-ile-statik-site.md) | Arayüzü Astro ile statik siteye taşı | Kabul edildi |
| [0005](0005-kademeli-gecis.md) | Astro'ya kademeli geçiş, eski sayfalar public/ altında | Kabul edildi |
