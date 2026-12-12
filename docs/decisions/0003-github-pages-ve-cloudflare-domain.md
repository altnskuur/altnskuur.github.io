# 0003. GitHub Pages + Cloudflare'de domain

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-12 (GitHub Pages 2026-09'dan beri kullanılıyor)

## Bağlam
Site statik: sunucuda çalışan bir kod yok, sadece HTML/CSS/JS ve markdown dosyaları servis ediliyor. Kod zaten GitHub'da. Kişisel bir domain isteniyordu, ama masrafın ve bakımın düşük kalması önemliydi.

## Değerlendirilen seçenekler
- **GitHub Pages:** ücretsiz, repo ile aynı yerde, Actions ile deploy. Ücretsiz planda repo public olmalı; backend yok.
- **Cloudflare Pages:** ücretsiz, hızlı, gerektiğinde Workers ile backend eklenebiliyor. Taşıma işi gerekiyor.
- **Netlify / Vercel:** benzer, ücretsiz planları var; ek bir hesap ve platform.
- **Kendi sunucusu (VPS):** tam kontrol, ama ücretli ve bakım (güncelleme, güvenlik) senin işin.

## Karar
Site GitHub Pages'te, `.github/workflows/static.yml` ile deploy ediliyor. Domain `altnskuur.com` Cloudflare Registrar'dan alındı (yıllık 11,17 $, otomatik yenileme), DNS Cloudflare'de. Kayıtlar "DNS only" (gri bulut): GitHub'ın domain kontrolü ve HTTPS sertifikası için gerekli. `altnskuur.github.io` otomatik olarak `altnskuur.com`'a yönleniyor. Repo bunun için public yapıldı; commit geçmişinde gizli bilgi taraması temiz çıktı, Notion token'ı sadece Actions secret'ında.

## Sonuçlar
- **İyi:** sıfır sunucu maliyeti, sıfır bakım, HTTPS otomatik. Domain Cloudflare'de olduğu için ileride Cloudflare Pages/Workers'a geçmek sadece birkaç DNS kaydı değişikliği.
- **Bedeli:** backend yok. Guestbook gibi veri saklayan bir özellik GitHub Pages'te tek başına yapılamaz. Repo public olmak zorunda.
- **Ne zaman yeniden bakılır:** guestbook yapılırken (muhtemelen Cloudflare Workers + bir veritabanı); ya da build/deploy ihtiyaçları GitHub Pages'i aştığında.

## Embedded karşılığı
- **GitHub Pages:** kendi PCB'ni tasarlamak yerine hazır bir geliştirme kartı kullanmak gibi. Hızlı ve ucuz, ama kartın sunduğu çevre birimleriyle sınırlısın.
- **DNS:** bir isim → adres tablosu. CAN ağında bir düğümün adını ID'sine eşleyen tablo gibi; `altnskuur.com` ismi, GitHub sunucularının IP adreslerine çözülüyor.
- **Gri bulut / turuncu bulut:** Cloudflare'in araya girip trafiği proxy'lemesi, araya bir gateway koymak gibi. GitHub sertifika verirken doğrudan kendisiyle konuşmak istediği için gateway'i kapalı tutuyoruz.
