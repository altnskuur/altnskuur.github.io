---

# Class

C programlamada her şey açık ve ortadadır. C++ ile `public`, `private`, yapıları gelmiş ve gizleme metotları gelişmiştir.

## General Definitions

```c++
class smallclss{

	private:
		int some_data;
	
	public:
		void set_data(int d) { some_data = d; }
		void show_data() { std::cout << "data: " << some_data; }
}
```

`public` type:

- Dışarıdan doğrudan erişilebilen members.
- Bu alandaki fonksiyonlar class’ın dışarıya açılan kapısıdır. API fonksiyonlarıdır diyebiliriz.
- Constructor, Destructor, Getter-Setter functions buradadır.

`private` type:

- Dışarıdan doğrudan erişime kapalı, ancak aracı public methods ile erişilebilen members.
- Dataların 99%’u private tutulmalı

---

`protected` type:

- Kalıtım (Inheritance / Miras alma) senaryoları için özel olarak tasarlanmıştır.
- `protected` alan, `private` ile `public` arasında bir köprüdür. * Dış dünyaya karşı `private`'tır: `main()` fonksiyonu veya sınıfla bağı olmayan herhangi bir dış kod, `protected` bir üyeye (değişken veya fonksiyon) doğrudan erişemez.
- Çocuk sınıflara karşı `public`'tir: O sınıftan türetilen (miras alan) tüm alt sınıflar (derived classes), sanki kendi içlerindeymiş gibi `protected` üyelere doğrudan erişebilir.
- Eğer bir sınıf tasarlıyorsan ve *"Bu değişkeni dış dünya görmesin, değiştiremesin (Private olsun). Ama yarın bir gün ben bu sınıftan yeni bir sınıf türetirsem, o alt sınıf bu değişkene performanslı ve doğrudan bir şekilde erişebilsin"* diyorsan, o üyeyi `protected` yaparsın.

```c++
#include <iostream>
#include <cstdint>

// 1. BASE CLASS (Taban Sınıf)
class Sensor {
private:
    int gizliID; // Sadece ve sadece Sensor sınıfı içinden erişilebilir.

protected:
    uint16_t rawData; // Dışarıya kapalı, ama alt sınıflar (I2CSensor) doğrudan erişebilir!

public:
    Sensor() : gizliID(101), rawData(0) {}
    
    void powerOn() {
        std::cout << "Sensor enerjilendirildi.\n";
    }
};

// 2. DERIVED CLASS (Türetilmiş / Alt Sınıf)
class I2CSensor : public Sensor {
private:
    uint8_t i2cAddress;

public:
    I2CSensor(uint8_t address) : i2cAddress(address) {}

    void readFromBus() {
        // I2C hattından veri okuma simülasyonu
        // 'rawData' değişkenine doğrudan erişebiliyoruz çünkü o PROTECTED!
        rawData = 0x3A7F; 
        
        // gizliID = 202; // DERLEME HATASI! gizliID private olduğu için alt sınıf bile erişemez.
        
        std::cout << "I2C cihazindan (0x" << std::hex << (int)i2cAddress 
                  << ") veri okundu. Ham Veri: 0x" << rawData << "\n";
    }
};

// 3. KULLANIM (Dış Dünya)
int main() {
    I2CSensor mySensor(0x4A);
    
    mySensor.powerOn();     // OK: Public fonksiyon çağrılabilir.
    mySensor.readFromBus(); // OK: Public fonksiyon çağrılabilir.

    // mySensor.rawData = 0; // DERLEME HATASI! main fonksiyonu dış dünya olduğu için protected alana dokunamaz.
    
    return 0;
}
```

## Class vs Struct

C++ dilinde `struct` (yapı) ve `class` (sınıf) teknik olarak neredeyse tamamen aynıdır. Yani bir `struct` içinde fonksiyonlar tanımlayabilir, kalıtım (inheritance) alabilir ve çok biçimlilik (polymorphism) kullanabilirsin.

Ancak aralarında, kodu derlerken ve mimariyi tasarlarken iki temel teknik fark ve kültürel bir kullanım farkı vardır. Bütün olay **varsayılan (default)** erişim belirteçlerinde (access modifiers) biter:

### Access Control

- `struct`: İçindeki üyeler (değişkenler ve fonksiyonlar) aksini belirtmediğin sürece varsayılan olarak `public`'tir.
- `class`: İçindeki üyeler aksini belirtmediğin sürece varsayılan olarak `private`'tır

```c++
struct NesneS {
    int x; // PUBLIC: Dışarıdan doğrudan erişilebilir (nesne.x)
};

class NesneC {
    int x; // PRIVATE: Dışarıdan erişilemez, derleme hatası verir!
};
```

### Inheritance

Bir sınıftan veya struct'tan miras alırken de aynı varsayılan kural geçerlidir:

- `struct`: Bir taban sınıftan miras alırken varsayılan olarak `public` kalıtım yapar.
- `class`: Bir taban sınıftan miras alırken varsayılan olarak `private` kalıtım yapar.

```c++
class Base {};

struct DerivedS : Base {}; // public inheritance (class Base -> public Base)
class DerivedC  : Base {}; // private inheritance (class Base -> private Base)
```

---

Eğer amaç sadece data container yapmak ise ve bu verilerin üzerinde karmaşık business logic, encapsulation veya invariant'lar yoksa `struct` kullanılır.

- **Örnekler:** Bir 3D koordinat (`Point3D { float x, y, z; }`), bir konfigürasyon paketi, bir ağ paketinin header yapısı veya donanımdan okunan register haritası (özellikle gömülü sistemlerde). 
- İçinde fonksiyon olsa bile bu fonksiyonlar genelde sadece veriyi manipüle eden basit yardımcı fonksiyonlardır (örn: constructor veya `print()`).

Eğer sınıfın içindeki verilerin dışarıdan rastgele değiştirilmemesi gerekiyorsa, veriler arasında bir tutarlılık ilişkisi varsa ve dış dünyaya bir arayüz (API) sunuluyorsa `class` kullanılır.

- **Örnekler:** Bir donanım sürücüsü (`SPI_Driver`), bir veritabanı bağlantı yönetici, bir dosya sistemi loglayıcısı.
- İçerideki değişkenler `private` veya `protected` tutulur; dış dünya bunlara kontrollü `public` fonksiyonlar (getter/setter veya doğrudan işlevsel metotlar) üzerinden erişir.

| **Özellik** | **struct** | **class** |
|---|---|---|
| **Varsayılan Erişim** | `public` | `private` |
| **Varsayılan Kalıtım** | `public` | `private` |
| **Kullanım Amacı** | Sadece veri tutmak (Data-centric) | Davranış ve Kapsülleme (Behavior-centric) |
| **Gömülü Dünyası** | Register eşlemeleri, C-API uyumluluğu | Donanım soyutlama katmanları (HAL), Sürücüler |

### Fake Class Structure in C Programming 

C dilinde (Pure C) `struct` içinde `public` veya `private` gibi etiketler (keywords) kesinlikle yoktur. Aynı şekilde C'deki bir `struct` içine doğrudan bir fonksiyon tanımı (`void calis() { ... }` gibi) da yazamazsın.

Bu özelliklerin tamamı **C++** ile birlikte gelen Nesne Yönelimli Programlama (OOP) yetenekleridir. C dili ise fonksiyonel/prosedürel bir dildir; veri ile o veriyi işleyen fonksiyonları dil seviyesinde birbirinden ayrı tutar.

Connecting Functions in `struct` (Function Pointer)

```c++
struct motor{
	
	int hiz;
	// Function Pointer Definition. Define name as pointer, give parameters for matching with the original outside function.
	void (*hizArttir)(struct Motor* self, int miktar);
}

// Real function outside of the struct
void motorHizArttir(struct Motor* self, int miktar){
	
	self-hiz += miktar;
}

int main(){

	struct Motor m1;
	m1.hiz = 0;
	// Connection outside function with the inside function pointer
	m1.hizArttir = motorHizArttir;
	
	m1.hizArttir(&m1, 60);
}
```

Copy `private` Characterization (Opaque Pointer - Abstract Data Type)

C'de struct içindeki bir değişkene dışarıdan erişimi tamamen engellemek (`private` yapmak) istiyorsan, **Opaque Pointer** (Mat/Şeffaf Olmayan Gösterici) tekniğini kullanırsın. C dünyasında tam kapsülleme sağlamanın tek yolu budur.

Bunun için `.h` (header) dosyasında struct'ın içini dış dünyaya gizler, sadece ismini bildirirsin (Forward Declaration). İçerik ise sadece `.c` dosyasında tanımlanır.

```c++
#ifndef MOTOR_H
#define MOTOR_H

// Sadece struct ismi var, içinde ne olduğunu dış dünya (main) göremez!
typedef struct Motor Motor; 

// Kullanıcının çağırabileceği PUBLIC fonksiyonlar
Motor* motor_olustur(void);
void motor_hiz_set(Motor* m, int hiz);
int motor_hiz_get(Motor* m);

#endif
```

```c++
#include "Motor.h"
#include <stdlib.h>

// Struct'ın gerçek içi sadece burada tanımlı. Tamamen PRIVATE!
struct Motor {
    int gizli_hiz; 
    int voltaj;
};

Motor* motor_olustur(void) {
    Motor* m = malloc(sizeof(struct Motor));
    m->gizli_hiz = 0;
    m->voltaj = 12;
    return m;
}

void motor_hiz_set(Motor* m, int hiz) {
    if (hiz <= 250) { // Güvenlik kontrolü (Validation)
        m->gizli_hiz = hiz;
    }
}

int motor_hiz_get(Motor* m) {
    return m->gizli_hiz;
}
```

```c++
#include "Motor.h"

int main() {
    Motor* mmy = motor_olustur();
    
    // mmy->gizli_hiz = 100; // DERLEME HATASI! main struct içini göremez (Private).
    
    motor_hiz_set(mmy, 120); // Doğru kullanım (Public interface)
    
    return 0;
}
```

# Constructors

Bir sınıftan (class) `object` ürettiğin zaman, o nesnenin içindeki değişkenler hafızada rastgele (garbage) değerlerle açılır. Constructor, bu rastgele değerlerin önüne geçmek ve nesneyi güvenli, tutarlı bir başlangıç durumuna (valid state) getirmek için otomatik çalışan özel bir fonksiyondur.

**C++'taki Katı Kuralları:**

- İsmi sınıf ismiyle birebir aynı olmak zorundadır.
- Geri dönüş tipi (return type) kesinlikle yoktur (`void` bile yazamazsın).
- Nesne yaratıldığında otomatik olarak çağrılır, sen onu fonksiyon gibi `nesne.Constructor()` diye çağıramazsın.
- Genelde dışarıdan nesne üretilebilsin diye `public` alanda tanımlanır (Singleton pattern gibi istisnalar hariç).

### Singleton

Normal şartlarda bir `class` tanımladığında, dış dünya o sınıftan dilediği kadar nesne (`object`) üretebilir. Ancak bazı durumlarda, tüm sistem genelinde bir sınıftan **sadece ve sadece tek bir nesne (single instance)** bulunmasını ve bu nesneye her yerden **global bir erişim noktası** sağlanmasını istersiniz.

**Temel Amacı:** Sistemde birden fazla kopyasının olması durumunda kaos yaratacak, donanımı kilitleyecek veya veri tutarsızlığına yol açacak kaynakları tek bir merkezden yönetmektir.

**Gerçek Dünya / Gömülü Sistem Örnekleri:**

- **UART/SPI/I2C Sürücüleri:** Mikrodenetleyicide sadece bir tane fiziksel `UART0` çevre birimi vardır. Eğer kodun farklı yerlerinde birden fazla UART nesnesi üretilirse, hepsi aynı register'lara aynı anda yazmaya çalışır ve donanım kilitlenir. UART sınıfı Singleton olmalıdır.
- **Log Sistemi (**`Logger`**):** Projenin her yerinden diske veya seri porta log atılır. Eğer her log atmak isteyen yeni bir dosya/log nesnesi açarsa, dosya yazma çakışmaları (race condition) yaşanır.
- **Bellek Yöneticisi (Memory Manager):** Heap alanını yöneten mekanizmanın tek bir elden çalışması gerekir.

```c++
#include <iostream>

class UARTManager {
private:
    // 1. İSTİSNA: Constructor ve Destructor PRIVATE! Dışarıdan nesne üretilemez.
    UARTManager() {
        std::iostream::sync_with_stdio(false); // Örnek donanım init simülasyonu
        std::cout << "UART0 Donanimi Ilklendirildi (Sadece 1 kere calisir).\n";
    }
    
    // Kopyalamayı ve atamayı da kesinlikle yasaklıyoruz
    UARTManager(const UARTManager&) = delete;
    UARTManager& operator=(const UARTManager&) = delete;

public:
    // 2. Global Erişim Noktası (Static Fonksiyon)
    static UARTManager& getInstance() {
        // Bu static nesne fonksiyon ilk çağrıldığında RAM'de (Data/BSS) üretilir.
        // Sonraki çağrılarda hep aynı nesne referansı dönülür.
        static UARTManager instance; 
        return instance;
    }

    // Sınıfın normal iş yapan public fonksiyonu
    void sendData(const char* data) {
        std::cout << "UART0 üzerinden giden veri: " << data << "\n";
    }
};

int main() {
    // UARTManager yeniSürücü; // DERLEME HATASI! Constructor private.

    // Doğru Kullanım: Sistemin her yerinden aynı nesneye erişim
    UARTManager& uart = UARTManager::getInstance();
    uart.sendData("Hello Gömülü Dünya!");

    // Başka bir kod bloğunda tekrar çağrıldığında yeni nesne üretilmez, ilki çağrılır:
    UARTManager::getInstance().sendData("Test Mesaji");

    return 0;
}
```

**Avantajları:**

- **Kontrollü Erişim:** Donanıma veya kritik kaynağa eş zamanlı (concurrent) hatalı erişimleri engeller.
- **Lazy Initialization:** Nesne program başlar başlamaz değil, ilk ihtiyaç duyulduğunda (`getInstance()` ilk çağrıldığında) üretilir. Bu sayede RAM/Flash optimizasyonu sağlar.

**Dezavantajları (Neden Eleştirilir?):**

- **Global Değişken Günahı:** Singleton aslında nesne kılıfına uydurulmuş gelişmiş bir global değişkendir. Projenin her yerinden erişilebildiği için kodun bağımlılıklarını (coupling) arttırır.
- **Unit Test Zorluğu:** Nesne durumu (state) tüm program boyunca korunduğu için, bir test senaryosunda değişen veri diğer test senaryosunu etkileyebilir. Test yazmayı zorlaştırır.

Reference 

C dilinde bir nesnenin (struct'ın) adresini kopyalamadan taşımak için **pointer (gösterici)** kullanırsın: `UARTManager*`. C++ ise buna ek olarak **Reference (Referans)** kavramını getirmiştir: `UARTManager&`.

Referans, aslında arkada tamamen bir pointer gibi çalışır ama syntax (yazım) olarak normal bir değişkenmiş gibi davranır. Yani referans, **var olan bir nesneye takılmış bir "takma ad" (alias)** gibidir.

Eğer fonksiyonun dönüş tipini `UARTManager&` yaparsak, derleyiciye şunu demiş oluruz:

> *"Ben bu fonksiyondan yeni bir UARTManager nesnesi kopyalayıp dönmeyeceğim. Hafızada (RAM) zaten halihazırda var olan o tek bir nesnenin* ***kendisini (adresini)*** *referans olarak döneceğim."*

---

```c++
UARTManager& uart = UARTManager::getInstance();
```

Burada arka planda sırasıyla şunlar yaşanır:

1. `UARTManager::getInstance()` çağrılır: * Fonksiyonun içine girilir. İçeride `static UARTManager instance;` satırı var.
  - C++ kurallarına göre bir fonksiyonun içindeki `static` bir nesne, program boyunca sadece ilk çağrıldığında ve sadece 1 kere initialize edilir (yaratılır) ve fonksiyon bitse bile hafızadan (RAM'deki Data/BSS segmentinden) silinmez.
  - İşte o meşhur `private` olan constructor tam bu esnada, sınıfın kendi içinden tetiklenir ve donanımı ayağa kaldırır.
  - Fonksiyon, bu yaratılan gizli `instance` nesnesinin referansını (`&`) geriye döner.
2. `UARTManager& uart = ...` eşitlemesi yapılır:
  - `main` fonksiyonu içinde `uart` adında yeni bir nesne yaratılmaz!
  - `uart` ismi, az önce fonksiyonun içinde yaratılan ve RAM'de yaşayan o gizli static `instance` nesnesinin takma adı olur. `uart` üzerinde yapacağın her şey, doğrudan o gizli nesneye etki eder.

```c++
uart.sendData("Hello Gömülü Dünya!");
```

C dilinde bir nesneyi kopyalamadan bir fonksiyona göndermek veya onun üzerinde değişiklik yapmak istiyorsan **tek bir çaren vardır**: Pointer kullanmak.

```c++
// C DİLİNDE (Sadece Pointer)
void hiziArttir(int* hizPtr) {
    *hizPtr = *hizPtr + 10; // Sürekli yıldız (*) kullanmak zorundasın
}

int main() {
    int arabaHizi = 90;
    hiziArttir(&arabaHizi); // Fonksiyona adresi elle (&) geçiyorsun
    return 0;
}
```

C++'taki referans mantığı, yukarıdaki kodun yıldızlardan (`*`) ve adres geçmelerden (`&`) arındırılmış halidir. Arka planda yine pointer çalışır ama sen kodda bunu görmezsin.

```c++
// C++ DİLİNDE (Reference)
void hiziArttir(int& hizRef) { 
    hizRef = hizRef + 10; // Normal değişken gibi tertemiz kullanıyorsun!
}

int main() {
    int arabaHizi = 90;
    hiziArttir(arabaHizi); // Adres falan geçmiyorsun, doğrudan değişkeni veriyorsun
    return 0;
}
```

**Neden C'de Referans Yok? (Pointer vs Reference)**

- **İlklendirme Zorunluluğu:** C++'ta bir referans oluşturduğun an onu bir değişkene bağlamak zorundasın. `int& ref;` diyerek boşta referans bırakamazsın. C'de ise `int* ptr;` deyip pointer'ı boş bırakabilir (wild pointer), sonra adres atayabilirsin.
- **Değiştirilemezlik (Re-seating Yasaktır):** C++'ta bir referans bir kere bir değişkene bağlandı mı, ölene kadar ona sadık kalır. Başka bir değişkenin adresiyle güncellenemez. C'deki pointer ise maymun iştahlıdır; bugün `x`'in adresini tutarken, yarın `y`'in adresini tutabilir.
- **NULL Olamazlar:** Referanslar hiçbir zaman `NULL` (veya `nullptr`) olamaz. Gerçek bir nesneye işaret etmek zorundadırlar. C'de ise pointer'ların `NULL` olup olmadığını (`if (ptr != NULL)`) sürekli kontrol etmek zorundasındır.

---

> 

`void hiziArttir(int* hizRef)` olsaydı mainde bu `int arabaHizi = 90;`  `hiziArttir(&arabaHizi);` olarak verilecekti ama `void hiziArttir(int& hizRef)` olduğunda mainde bu `int arabaHizi = 90;`  `hiziArttir(arabaHizi);` olarak verilebiliyor. İkisi arasındaki tek fark bu mudur

Yazım (syntax) olarak en büyük ve en gözle görülür fark kesinlikle budur. `&` kullandığında kodun çağrılma şeklini tertemiz yapmış olursun. Ancak arka planda, derleyici seviyesinde ve kod güvenliğinde hayat kurtaran 3 çok kritik fark daha var. "Tek fark bu mudur?" sorunun cevabı koca bir hayır.

1. `NULL` (Boş) Olabilme Güvenliği (En Büyük Fark)

- **Pointer (**`int*`**):** Bir pointer `NULL` **(veya** `nullptr`**)** değerini alabilir. Yani fonksiyona hiçbir adresi işaret etmeyen boş bir pointer gönderebilirsin. Bu yüzden fonksiyonun içinde *her zaman* güvenlik kontrolü yapmak zorundasın:
```c++
void hiziArttir(int* hizPtr) {
    if (hizPtr != nullptr) { // Bu kontrolü unutursan program çökebilir (Crash / SegFault)
        *hizPtr += 10;
    }
}
```

- **Reference (**`int&`**):** Bir referans **asla NULL olamaz**. Hafızada mutlaka var olan canlı bir değişkeni göstermek zorundadır. Bu yüzden fonksiyonun içinde `nullptr` kontrolü yapmana gerek yoktur, kodun %100 güvenli olduğunu bilirsin.

2. Sadakat (Re-seating) Farkı

- **Pointer (**`int*`**):** Bir pointer'ın işaret ettiği adresi fonksiyonun içinde veya kodun devamında canın istediği gibi değiştirebilirsin. Bugün `arabaHizi`'nin adresini tutarken, alt satırda `motorSicakligi`'nın adresini tutmaya başlayabilir.
- **Reference (**`int&`**):** Referans bir kere bir değişkene bağlandı mı, **asla başka bir değişim adresiyle güncellenemez**. Ölene kadar o değişkene sadık kalır. Fonksiyon içinde `hizRef = baskaDegisken;` yazarsan, referansın adresini değiştirmiş olmazsın, `arabaHizi`'nin içine `baskaDegisken`'in değerini kopyalamış olursun.

3. Fonksiyon İçindeki Kullanım Kolaylığı

- **Pointer kullanırsan:** Değişkenin değerine ulaşmak veya onu değiştirmek için her seferinde başına yıldız () koymak (dereference etmek) zorundasın.
```c++
*hizPtr = *hizPtr + 10;
```

- **Referans kullanırsan:** Sanki yerel, normal bir değişkenmiş gibi doğrudan ismiyle işlem yaparsın, arkadaki pointer mekanizmasını derleyici yönetir.
```c++
hizRef = hizRef + 10;
```

Donanım ve işlemci seviyesinde ikisi arasında hiçbir fark yoktur. **Derleyici,** `int& hizRef` **gördüğü zaman derleme aşamasında bunu tıpkı bir** `int* const` **(adresi değiştirilemez pointer) gibi ele alır** ve ürettiği assembly kodunda yine adresler (register'lar üzerinden dolaylı erişim) kullanılır.

# Classes, Objects, and Memory

![](core/assets/35d945c9dc4380738437eaabc9359955/01.png)

# Static Class Data

![](core/assets/35d945c9dc4380738437eaabc9359955/02.png)

# Getter and Setter Functions

### Getter Function

Sınıf içindeki `private` bir değişkenin değerini, dış dünyaya doğrudan değiştirtmeden, güvenli bir şekilde okumak için kullanılan fonksiyondur.

```c++
int getHiz() const { 
    return hiz; 
}
```

### Setter Function

Sınıf içindeki `private` bir değişkenin değerini, dış dünyadan gelen veriyi filtreleyip güncellemek veya değiştirmek için kullanılan fonksiyondur.

```c++
void setHiz(int yeniHiz) {
    if (yeniHiz >= 0 && yeniHiz <= 250) { // Güvenlik / Veri doğrulama
        hiz = yeniHiz;
    }
}
```

### Single Function Both Includes Getter and Setter Function

Sırrımız, fonksiyondan değişkenin kopyasını değil, az önce konuştuğumuz gibi kendisini, yani referansını (`int&`) dönmek.

```c++
#include <iostream>

class Motor {
private:
    int rpm = 0; // Private değişken

public:
    // Hem Getter hem Setter olan o tek fonksiyon:
    int& RPM() {
        return rpm; // Değişkenin kopyasını değil, referansını dönüyoruz!
    }
};

int main() {
    Motor m1;

    // 1. SETTER gibi kullanımı:
    // Fonksiyon sol tarafta (Lvalue) yer alıyor. 
    // Doğrudan rpm'in hafıza hücresine 3000 yazıyoruz.
    m1.RPM() = 3000; 

    // 2. GETTER gibi kullanımı:
    // Fonksiyon sağ tarafta (Rvalue) yer alıyor. 
    // Hafızadaki değeri okuyup ekrana basıyoruz.
    std::cout << "Anlik RPM: " << m1.RPM() << "\n"; // Çıktı: 3000

    return 0;
}
```

### **C++ Standart Kütüphanesinden Gerçek Örnekler**

Bizzat C++'ın kendi çekirdeğinde (`std::vector`, `std::map`, `std::string` gibi yapılarda) sürekli kullanılır. Örneğin, bir `std::vector` kullandığında köşeli parantez operatörü (`[]`) tam olarak bu mantıkla çalışır:

```c++
std::vector<int> v = {10, 20, 30};

int x = v[1]; // GETTER: v[1] bize referans döner, x'e 20 atanır.
v[1] = 99;    // SETTER: v[1]'in döndüğü referansa doğrudan 99 yazarız.
```

### Possible Error Cause: `const` Overloading

Yukarıdaki kod harika çalışır ama çok büyük bir açığı vardır. Eğer bir gün bu nesneyi `const` (değiştirilemez) yaparsan veya fonksiyona `const Motor& m` olarak geçersen, yukarıdaki fonksiyon derleme hatası verir. Çünkü `int&` dönen fonksiyon, nesneyi değiştirme potansiyeline sahiptir.

Bunu çözmek için modern C++'ta bu tek fonksiyon **overload** edilir (biri normal, biri `const` sürümü):

```c++
class Motor {
private:
    int rpm = 0;

public:
    // 1. const olmayan nesneler için (Hem okunabilir hem yazılabilir)
    int& RPM() { return rpm; }

    // 2. const nesneler için (SADECE okunabilir - Getter)
    const int& RPM() const { return rpm; }
};
```

### Advantages - Disadvantages

- **Avantajı:** Sınıfın arayüzünü (API) acayip temizler. `getRPM()` ve `setRPM(int x)` diye iki ayrı fonksiyon kalabalığından kurtulursun. Kod, normal bir değişkenle oynuyormuş gibi doğal durur.
- **Dezavantajı (Gömülü Sistem Uyarısı):** Encapsulation'ı (Kapsellemeyi) biraz zayıflatır. Çünkü referansı dışarıya verdiğin an, kullanıcı oraya `m1.RPM() = -5000;` gibi mantıksız bir değer de yazabilir. Eğer setter fonksiyonunun içinde *"hız 250'den büyük olamaz, 0'dan küçük olamaz"* gibi **veri doğrulama (validation)** kontrolleri yapman gerekiyorsa, bu tek fonksiyon yöntemi patlar. Kontrol gerekiyorsa klasik `setRPM()` yazmak zorundasın.

# Modern C++ (Cpp14 ve sonrası) ile Gelen Yenilikler

Modern C++ ($C++11$, $C++14$ ve sonrası), nesne yönelimli programlamanın bu temel taşlarını çok daha güvenli, performanslı ve derleme zamanında ($compile-time$) çözülebilir hale getirdi.

## Constructor Innovations

Modern C++, constructor kalabalığını azaltmak ve hataları önlemek için harika araçlar sundu:

- **Delegating Constructors (C++11):** Bir constructor'ın başka bir constructor'ı çağırmasını sağlar. Kod tekrarını engeller.
- **Default Member Initialization (C++11):** Sınıf değişkenlerine doğrudan tanımlandığı yerde ilk değer atayabilme lüksüdür. Constructor yazmasan bile değişkenler çöp değer almaz.
- `= default` **ve** `= delete` **(C++11):** Derleyicinin otomatik ürettiği fonksiyonları zorlamak (`default`) veya Singleton örneğinde yaptığımız gibi kopyalamayı kesin olarak yasaklamak (`delete`) için kullanılır.

```c++
class Sensor {
private:
    int ID = 101; // Default Member Initialization
    int frequency;

public:
    // Delegating Constructor: Küçük olan, büyüğü çağırıyor
    Sensor() : Sensor(50) {} 
    Sensor(int freq) : frequency(freq) {} // Asıl işi yapan

    Sensor(const Sensor&) = delete; // Kopyalamayı yasakla
};
```

## `constexpr` & `consteval` Classes (C++14 / C++20)

C++14 ile birlikte constructor'lar ve üye fonksiyonlar `constexpr` etiketini tam anlamıyla kullanmaya başladı. C++20ise bunu `consteval` ile bir adım öteye taşıdı. Eğer bir nesnenin ilk değerleri derleme zamanında belliyse, o nesne RAM'de hiç yer kaplamadan, daha kod derlenirken üretilir ve constructor'ı derleme aşamasında çalıştırılıp bitirilir.

```c++
class Point {
public:
    int x, y;
    // C++14 constexpr constructor
    constexpr Point(int r, int c) : x(r), y(c) {}
};

int main() {
    // Bu nesne çalışma zamanında DEĞİL, derleme zamanında oluşur!
    constexpr Point p(10, 20); 
}
```

## `std::call_once` Except Classical Singleton (C++11)

Meyers' Singleton örneğinde fonksiyon içindeki `static` nesnenin thread-safe (iş parçacığı güvenli) olduğunu konuşmuştuk. Modern C++, çoklu çekirdek (multithreading) ortamlarında Singleton veya benzeri "yalnızca bir kez çalışması gereken" ilklendirme süreçleri için `std::call_once` ve `std::once_flag` mekanizmalarını getirdi.

## Smart Pointers (C++14)

Artık Modern C++'ta `new` ve `delete` anahtar kelimelerini kullanmak neredeyse tamamen yasaklanmıştır. Nesneler `std::make_unique` veya `std::make_shared` ile oluşturulur. Nesneyle işin bittiğinde hafızadan otomatik silinir (RAII prensibi), böylece memory leak (hafıza sızıntısı) ihtimali sıfıra iner.

```c++
#include <memory>

class SafeClass { /*...*/ };

int main() {
    // C++14 tarzı güvenli nesne üretimi. 
    // Ne 'new' var ne 'delete'. Hafıza yönetimi otomatik!
    auto ptr = std::make_unique<SafeClass>(); 
}
```

## Designated Initializers (C++20)

Özellikle C dilinden gelen ve `struct` yapılarını sıklıkla register eşlemelerinde veya veri paketlerinde kullanan gömülü yazılımcıların favori Modern C++ özelliğidir. Nesne oluştururken değişken isimlerini belirterek ilk değer atamayı sağlar:

```c++
struct DriverConfig {
    int baudRate;
    bool parityBit;
};

// C++20 Designated Initializers
DriverConfig config{ .baudRate = 115200, .parityBit = false };
```
