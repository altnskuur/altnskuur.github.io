# 0001. Mimari kararları ADR olarak kaydet

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-12

## Bağlam
Site; Notion senkronu, GitHub Actions, iki ayrı arayüz (terminal ve UI) ve bir custom domain ile büyüdü. Bu kararların çoğu sohbetlerde verildi ve hiçbir yerde gerekçesiyle yazılı değil. Ayrıca site sahibi embedded tarafından geliyor ve backend/web mimarisini öğrenmek istiyor.

## Değerlendirilen seçenekler
- **Hiçbir şey yazmamak:** hızlı, ama gerekçeler kayboluyor ve aynı tartışmalar tekrar yapılıyor.
- **Tek bir uzun tasarım belgesi:** her şey bir yerde, ama zamanla eskiyor ve neyin ne zaman değiştiği görünmüyor.
- **Her karar için kısa bir ADR:** küçük, tarihli, değiştirilmeyen belgeler; geçmiş korunuyor.

## Karar
Her önemli mimari karar `docs/decisions/` altında numaralı bir ADR olarak yazılır. Her ADR'da bir "Embedded karşılığı" bölümü bulunur.

## Sonuçlar
- **İyi:** kararların nedeni kayıt altında; yeni bir şey denemeden önce eski gerekçeye bakılabiliyor; her ADR aynı zamanda bir ders notu.
- **Bedeli:** her karar için 10-20 dakika yazma işi.
- **Ne zaman yeniden bakılır:** ADR'lar kimse tarafından okunmuyor ve güncel tutulmuyorsa.

## Embedded karşılığı
Güvenlik kritik projelerde tasarım kararlarının gerekçesiyle izlenebilir olması beklenir: "neden bu RTOS, neden bu bus, neden bu bellek düzeni". ADR, bunun hafif ve tek kişilik bir versiyonu. Bir datasheet'in errata listesi gibi düşünebilirsin: neyin neden öyle olduğu, tarihiyle birlikte yazılı.
