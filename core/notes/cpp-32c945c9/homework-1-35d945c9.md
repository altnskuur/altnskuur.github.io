# Meteorolojik Veri Analiz ve Arşiv Sistemi

## 1. Amaç

Bu laboratuvar çalışmasının amacı, C++ dilindeki temel prosedürel programlama yetkinliklerini gerçek dünya senaryosu üzerinde test etmektir. Katılımcıdan, veriyi diskten okuyan, bellekte işleyen ve sonuçları raporlayan modüler bir sistem geliştirmesi beklenmektedir.

## 2. Senaryo

Yerel bir meteoroloji istasyonu, bir hafta boyunca her gün alınan sıcaklık verilerini `sensor_data.txt` dosyasında saklamaktadır. Geliştirilecek olan CLI uygulaması, bu verileri analiz ederek haftalık istatistiksel rapor oluşturmalı ve bu raporu `report.txt` dosyasına kaydetmelidir.

## 3. Teknik Gereksinimler

### A. Veri Giriş Formatı

`sensor_data.txt` dosyasının içeriği aşağıdaki formatta olmalıdır:

```
22.5 19.0 25.3 31.2 28.4 15.5 20.1
```

### B. Zorunlu Fonksiyon İmzaları

Projenin modüler yapısını korumak adına aşağıdaki fonksiyonların birebir tanımlanması gerekmektedir:

```c++
// Dizideki değerlerin aritmetik ortalamasını döndürür
double calculateAverage(const double arr[], int size);

// Referans parametreleri kullanarak min ve max değerlerini tespit eder
void findExtremes(const double arr[], int size, double &min, double &max);

// Ortalamaya göre sistem durumunu (Sıcak/Soğuk/Normal) belirler
std::string getStatusNote(double average);
```

## 4. Beklenen Rapor Formatı

Program çalıştıktan sonra oluşturulacak `report.txt` dosyasının içeriği şu şablona sahip olmalıdır:

```
-- HAFTALIK METEOROLOJİ RAPORU ---
İşlenen Veri Sayısı : 7
En Düşük Sıcaklık : [Değer]°C
En Yüksek Sıcaklık : [Değer]°C
Ortalama Sıcaklık : [Değer]°C
Sistem Notu : [Uyarı Mesajı]
----------------------------------
```

## 5. Değerlendirme Kriterleri (Checklist)

|  |  |  |
|---|---|---|
| **Kriter** | **Açıklama** | **Durum** |
| **Hata Yönetimi** | `sensor_data.txt` bulunamadığında program hata mesajı veriyor mu? | [ ] |
| **Pass-by-Reference** | `findExtremes` fonksiyonunda değerler referansla mı dönüyor? | [ ] |
| **Memory Safety** | Dizi sınırları (out-of-bounds) kontrol ediliyor mu? | [ ] |
| **File I/O** | `ifstream` ve `ofstream` akışları doğru şekilde kapatıldı mı? | [ ] |

## 6. Örnek Kod İskeleti (Başlangıç İçin)

```c++
#include <iostream>
#include <fstream>
#include <string>

// Fonksiyon prototiplerini buraya ekleyin...

int main() {
    const int DAYS = 7;
    double temperatures[DAYS];
    
    // 1. Dosyadan veri okuma
    // 2. Analiz fonksiyonlarını çağırma
    // 3. Dosyaya rapor yazma
    
    return 0;
}
```
