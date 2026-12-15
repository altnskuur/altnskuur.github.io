## 1. Proje Özeti

Bilgisayarınız ağır bir işlem yaparken (oyun, render, çok sayıda tarayıcı sekmesi vb.) aniden kilitlenmesini veya fanların kontrolsüzce dönmesini engelleyen akıllı bir "trafik polisi" uygulamasıdır.

Sıradan görev yöneticilerinden farkı, verileri bir gömülü sistem mühendisi gibi "süzerek" işlemesidir. Anlık performans sıçramalarını (parazitleri) eler ve sistemin gerçekten şişip şişmediğine karar verir. Eğer sistem kritik bir eşiği aşarsa, en çok kaynak tüketen uygulamayı tespit eder ve onu geçici olarak "uyku moduna" (askıya) alır. Sistem rahatladığında ise uygulamayı kaldığı yerden uyandırır.

---

## 2. Teknik Kapsam ve Mimari

Bu proje, **Gömülü Sistem (Embedded Systems)** prensipleri ile **Sistem Programlama** tekniklerini modern C++ çatısı altında birleştirir.

- **Veri Edinimi:** Windows API (`psapi.h`, `tlhelp32.h`) üzerinden gerçek zamanlı işlemci (CPU) ve bellek (RAM) telemetri verileri çekilir.
- **Halka Tampon (Circular Buffer):** Bellek kullanımını optimize etmek ve programın çalışma süresi boyunca sabit RAM tüketmesini sağlamak için veriler dairesel bir dizi mimarisinde saklanır.
- **Sinyal İşleme (Low-Pass Filter):** Donanım verilerindeki gürültüyü temizlemek ve kararlı bir trend elde etmek için Dijital Sinyal İşleme (DSP) algoritması uygulanır: $Yeni = (\alpha \cdot Ham) + ((1-\alpha) \cdot Eski)$.
- **Governor Mantığı:** Filtrelenmiş veri üzerinden "Eşik Analizi" yapılır. Eğer yük kararlı bir şekilde sınırın üzerindeyse aksiyon tetiklenir.
- **Proses Müdahalesi:** İşletim sistemi seviyesinde `SuspendThread` ve `ResumeThread` sinyalleri gönderilerek ilgili PID (Process ID) dondurulur veya devam ettirilir.

---

## 📅 Proje Yol Haritası

| Gün | Hedef | Teknik Yetkinlik |
|---|---|---|
| **1** | **Veri Madenciliği** | Yönetici haklarıyla en çok kaynak tüketen 3 uygulamayı (PID) bulma. |
| **2** | **Bellek Yönetimi** | `CircularBuffer` sınıfını yazma ve verileri $O(1)$ hızında saklama. |
| **3** | **Süzgeç (Filtre)** | `Low-Pass Filter` algoritmasıyla veriyi yumuşatma ve trend hesaplama. |
| **4** | **Karar Mekanizması** | Eşik değerleri ve aksiyon tetikleyicileri (Governor Logic) oluşturma. |
| **5** | **Müdahale Sistemi** | Hedef uygulamayı dondurma (Suspend) ve uyandırma (Resume) kodlaması. |
| **6** | **Hata ve Loglama** | Tüm sistem hareketlerini zaman damgalı bir `system_log.csv` dosyasına yazma. |
| **7** | **Optimizasyon** | Arka plan çalışma modu (Service) ve minimum kaynak tüketimi ayarları. |

---

## 🌟 [Opsiyonel] Grafiksel Arayüz (GUI)

Sistemin davranışlarını ve filtreleme başarısını görsel olarak izlemek isteyenler için ek bir katmandır:

- **Teknoloji:**  **Dear ImGui** kullanılarak doğrudan GPU (Ekran Kartı) üzerinden çizim yapılır, CPU üzerine yük bindirilmez.
- **Görselleştirme:**
  - **Canlı Grafik:** Filtrelenmiş veri ile ham verinin karşılaştırmalı çizgisel grafiği.
  - **Dashboard:** Sistem sağlığını gösteren minimalist durum göstergeleri (LED simülasyonu).
  - **Manuel Müdahale:** Askıya alınan süreçleri tek tıkla geri döndürme arayüzü.
- **Minimalizm:** Uygulama varsayılan olarak "System Tray" (sağ alt köşe) üzerinde sessizce çalışır.

---

### 🛡️ Kritik Güvenlik Notu

Bu uygulamanın işletim sistemi seviyesinde proseslere müdahale edebilmesi için **Yönetici (Administrator)** haklarıyla çalıştırılması zorunludur. Aksi takdirde "Access Denied" hatası alınacaktır.
