### 📂 Chapter 1: Temeller ve Prosedürel Programlama

- **Learning Goal:**  
|  |  |  |  |
|---|---|---|---|
| **Modül** | **Konu Başlıkları** | **Öğrenim Hedefleri (Learning Goals)** | **PPP (B. Stroustrup)** |
| **1. Giriş ve Ortam** | Derleme süreci (Compiling/Linking), IDE kurulumu, `Hello World`, `iostream`. | Kodun makine diline dönüşüm mantığını kavrar; standart girdi/çıktı akışlarını kullanır. | **Chapter 1 & 2:** Hello, World! |
| **2. Değişkenler** | Veri tipleri (`int`, `char`, `bool` vb.), `sizeof`, `const`, `scope` kavramı. | Verinin bellekteki kapladığı alanı anlar; sabitler ve değişken ömürlerini yönetir. | **Chapter 3:** Objects, Types, and Values |
| **3. Operatörler** | Aritmetik, mantıksal ve karşılaştırma operatörleri, işlem önceliği. | Karmaşık mantıksal sorgular oluşturur ve matematiksel formülleri koda döker. | **Chapter 3.5 & 3.9:** Operators |
| **4. Kontrol Akışı** | `if-else`, `switch-case`, `for`, `while`, `do-while`, `break/continue`. | Programın karar verme mekanizmalarını kurar; algoritmik döngüleri yönetir. | **Chapter 4:** Computation (Loops/Conditionals) |
| **5. Fonksiyonlar** | Tanımlama, Parametre geçme (**Value vs Reference**), Overloading, `return`. | Kodun tekrarını önler (DRY); bellek verimliliği için referans kullanımını öğrenir. | **Chapter 8:** Technicalities: Functions |
| **6. Diziler (Arrays)** | Tek/Çok boyutlu diziler, bellek yerleşimi, C-style stringler. | Ardışık veri yapılarını yönetir; dizilerde indis ve sınır güvenliği bilinci kazanır. | **Chapter 17.1 - 17.4:** Vector and Free Store |
| **7. Temel I/O** | `std::cin` doğrulama, `fstream` ile dosya okuma ve yazma işlemleri. | Kullanıcı hatalarını filtreler; veriyi disk üzerinde kalıcı hale getirmeyi başarır. | **Chapter 10:** Input and Output Streams |

- **Core Resources:**
  - 📖 **Reading:**  
    - [Programming Principles and Practice Using C++ - Bjarne Stroustrup](https://drive.google.com/file/d/1mVSR8ObWLk1I8ToRTl2DFdWZhqBnzNkI/view?usp=drive_link)
    - [Learn C++](https://www.learncpp.com/)
  - 🎥 **Watching:**  [C++ - The Cherno](https://www.youtube.com/playlist?list=PLlrATfBNZ98dudnM48yfGUldqGD0S4FFb)  
- **Deep Dive (Opsiyonel):**
  - [Forum tartışması, ek makale veya teknik detay linki]
- **Hands-on / Lab Activity:**
  - [ ] 

---

### 📂 Chapter 2: **Veri Tipleri ve Değişkenler**

- **Learning Goal:**  
|  |  |  |  |
|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri (Learning Goals)** | **C++ Primer (5th Ed.)** |
| **Temel Veri Tipleri** | Aritmetik tipler (`int`, `double`, `char`), işaretli/işaretsiz (signed/unsigned) kavramı. | Verilerin bellekteki byte karşılıklarını ve donanım seviyesindeki temsilini anlar. | **Chapter 2.1:** Primitive Built-in Types (s. 32-40) |
| **Değişken Tanımlama** | List Initialization `{ }`, atama ve ilk değer atama (initialization) farkı. | Nesnelerin (objects) nasıl yaratıldığını ve "default initialization" risklerini kavrar. | **Chapter 2.2:** Variables (s. 41-47) |
| **Değişken Kapsamı** | Yerel (local) ve global kapsam, iç içe geçmiş (nested) kapsam kuralları. | İsimlerin (names) nerede geçerli olduğunu anlayarak isim çakışmalarını önler. | **Chapter 2.2.4:** Scope of a Name (s. 48-50) |
| **Sabitler ve const** | `const` niteleyicisi, sabit ifadeler ve `constexpr` giriş. | Kodun değişmez kısımlarını koruma altına alarak "Read-Only" bellek mantığını anlar. | **Chapter 2.4:** const Qualifier (s. 59-67) |
| **Tip Dönüşümleri** | Örtülü (implicit) dönüşümler ve veri kaybı (loss of precision) senaryoları. | Tip güvenliğini sağlamayı ve beklenmedik mantıksal hatalardan kaçınmayı öğrenir. | **Chapter 2.1.2:** Type Conversions (s. 35-38) |

- **Core Resources:**
  - 📖 **Reading:**  [C++ Primer - Stanley B. Lippman](https://drive.google.com/file/d/1hWi6qD9F8e93maqZq6fmQOogAGZJai3Q/view?usp=drive_link)
  - 🎥 **Watching:**  [C++ Programming Course - Beginner to Advanced](https://www.youtube.com/watch?v=8jLOx1hD3_o)
  - **Practice:**  
    - [LeetCode](https://leetcode.com/)
    - [HackerRank](https://www.hackerrank.com/)
- **Deep Dive (Opsiyonel):**
  - [Forum tartışması, ek makale veya teknik detay linki]
- **Hands-on / Lab Activity:**
  - [ ] 
- 

---

### 📂 Chapter 3: **Nesne Yönelimli Programlama (OOP)**

- **Learning Goal:**  
|  |  |  |  |  |
|---|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri (Learning Goals)** | **Robert Lafore (OOP in C++)** | **C++ Primer (5th Ed.)** |
| **Sınıf ve Nesne (Class & Objects)** | Veri gizleme, `public`/`private` erişim belirleyicileri ve üye fonksiyonlar. | Gerçek dünya nesnelerini kod ortamında modellemeyi ve "Encapsulation" prensibini kavrar. | **Chapter 6:** Objects and Classes | **Chapter 7.1:** Defining Abstract Data Types (s. 254-265) |
| **Constructors & Destructors** | Default, Parameterized ve Copy constructor; Nesne yaşam döngüsü yönetimi. | Nesnelerin güvenli şekilde başlatılmasını ve bellekten silinme süreçlerini yönetir. | **Chapter 6:** (s. 211-225) | **Chapter 7.5:** Constructors Revisited (s. 288-297) |
| **Kalıtım (Inheritance)** | Türetilmiş sınıflar, `protected` erişimi ve çoklu kalıtıma giriş. | Kodun tekrar kullanılabilirliğini sağlar; sınıflar arası "is-a" ilişkisini kurar. | **Chapter 9:** Inheritance | **Chapter 15.2:** Defining Base and Derived Classes (s. 594-604) |
| **Polymorphism & Virtual Functions** | `virtual` anahtar kelimesi, Saf sanal fonksiyonlar ve Abstract sınıflar. | Çalışma zamanında (runtime) nesne davranışlarını değiştirme esnekliği kazanır. | **Chapter 11:** Virtual Functions | **Chapter 15.3:** Virtual Functions (s. 605-611) |
| **Operator Overloading** | Standart operatörlerin (`+`, `-`, `<<`) sınıflar için özelleştirilmesi. | Kendi veri tiplerinin (User-defined types) doğal bir şekilde (örn: `obj1 + obj2`) çalışmasını sağlar. | **Chapter 8:** Operator Overloading | **Chapter 14:** Overloaded Operations (s. 551-562) |

- **Core Resources:**
  - 📖 **Reading:**  [Object-Oriented Programming in C++ - Robert Lafore](https://drive.google.com/file/d/1aled4LWpQkBCorQeNdELrQMpCQGyJaJP/view?usp=drive_link)
  - 🎥 **Watching:**  
  - **Practice:**  
    - [LeetCode](https://leetcode.com/)
    - [HackerRank](https://www.hackerrank.com/)
- **Deep Dive (Opsiyonel):**
  - Kate Gregory – C++ Fundamentals | [Blog](http://www.gregcons.com/KateBlog/default.aspx) | [Videos](https://www.pluralsight.com/authors/kate-gregory)
- **Hands-on / Lab Activity:**
  - [ ] 
- 

---

### 📂 Chapter 4: Standart Şablon Kütüphanesi (STL) ve Generic Programming

- **Learning Goal:**  
|  |  |  |  |  |
|---|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri (Learning Goals)** | **Josuttis (STL Tutorial)** | **C++ Primer (5th Ed.)** |
| **STL Temelleri ve Konteynerlar** | STL mimarisi, Sequence Containers (`vector`, `deque`, `list`). | Veri yapılarını manuel yazmak yerine standart ve optimize araçları kullanmayı öğrenir. | **Chapter 4:** The Standard Template Library | **Chapter 9.2:** Container Library Overview (s. 329-335) |
| **İlişkisel Konteynerlar** | `map`, `set`, `multimap`, `multiset` ve Unordered yapılar. | Anahtar-değer (Key-Value) ilişkisi ile $O(\log n)$ ve $O(1)$ hızında arama yapmayı kavrar. | **Chapter 7:** Associative Containers | **Chapter 11:** Associative Containers (s. 421-430) |
| **Yineleyiciler (Iterators)** | Input, Output, Forward, Bidirectional ve Random Access iterators. | Konteyner bağımsız veri erişim mantığını ve işaretçi (pointer) benzeri soyutlamayı anlar. | **Chapter 9:** Iterators | **Chapter 3.4:** Introducing Iterators (s. 106-112) |
| **Standart Algoritmalar** | `sort`, `find`, `transform`, `accumulate` ve Lambda kullanımı. | Döngü yazmak yerine hazır fonksiyonlarla veri işleme (Functional Programming) yetisi kazanır. | **Chapter 11:** STL Algorithms | **Chapter 10:** Generic Algorithms (s. 375-390) |
| **Fonksiyon Nesneleri (Functors)** | Predefined functors, Predicates ve Bindings. | Algoritmalara özelleştirilmiş davranışlar enjekte etmeyi ve esnek kod yazmayı öğrenir. | **Chapter 10:** Function Objects | **Chapter 10.3:** Customizing Operations (s. 385-395) |

- **Core Resources:**
  - 📖 **Reading:**  [The C++ Standard Library - Nicolai M. Josuttis](https://drive.google.com/file/d/10k-PLvpFo2aMLsr51JWwSWQHjC0hIjzb/view?usp=drive_link)
  - 🎥 **Watching:**  [C++ Standard Library - Bo Qian](https://www.youtube.com/playlist?list=PL5jc9xFGsL8G3y3ywuFSvOuNm3GjBwdkb)
- **Hands-on / Lab Activity:**
  - [ ] 
- 

---

### 📂 Chapter 5: **Modern C++ (C++11/14/17/20)**

- **Learning Goal:**  
|  |  |  |  |  |
|---|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri (Learning Goals)** | **Scott Meyers (Effective Modern C++)** | **A Tour of C++ (Stroustrup)** |
| **Dönüşüm: C++11/14** | `auto`, `nullptr`, `decltype`, Range-based loops. | Derleyicinin tip çıkarımı yeteneklerini kullanarak daha temiz ve hatasız kod yazar. | **Item 1-6:** Deducting Types | **Chapter 1:** The Basics |
| **Akıllı İşaretçiler (Smart Pointers)** | `std::unique_ptr`, `std::shared_ptr`, `std::weak_ptr`. | Bellek sızıntılarını (memory leaks) manuel `delete` kullanmadan tamamen ortadan kaldırır. | **Item 18-22:** Smart Pointers | **Chapter 5.2:** Smart Pointers |
| **Taşıma Semantiği (Move Semantics)** | R-value References, `std::move`, `std::forward`. | Nesne kopyalama maliyetini sıfıra indirerek sistem performansını devasa düzeyde artırır. | **Item 23-30:** Rvalue Refs, Move Semantics | **Chapter 5.2.2:** Move and Copy |
| **Lambda İfadeleri** | Closures, Capture groups (`[&]`, `[=]`), `std::function`. | Fonksiyonları birer nesne gibi paslayarak "Functional Programming" pratiklerini uygular. | **Item 31-34:** Lambda Expressions | **Chapter 15.4:** Lambdas |
| **C++17/20 ve Ötesi** | Concepts, Ranges, `std::optional`, Coroutines. | Modern C++'ın en son özellikleriyle daha güvenli şablonlar ve asenkron yapılar kurar. | **Jason Turner - C++ Weekly** (Playlist) | **Chapter 13:** Concepts and Generic Prog. |

- **Core Resources:**
  - 📖 **Reading:**  
    - [Effective Modern C++ - Scott Meyers](https://drive.google.com/file/d/1WuAZGCdnIhTdoeJW4zLXL5v3qP0bPHq6/view?usp=drive_link)
    - [A Tour of C++ - Bjarne Stroustrup](https://drive.google.com/file/d/1ftwQt-tXOqky9ckIiUjNApYgVTaJkd6l/view?usp=drive_link)
  - 🎥 **Watching:**  [Jason Turner - C++ Weekly](https://www.youtube.com/@cppweekly/videos)
  - **Practice:**  
    - [Exercism](https://exercism.org/)
    - [C++ Quiz](https://cppquiz.org/quiz/question/337)
- **Deep Dive (Opsiyonel):**
  - C++ Core Guidelines: Bjarne Stroustrup ve Herb Sutter tarafından hazırlanan, C++'ın "kutsal kitabı" niteliğindeki kurallar dizisidir. 
Hangi özelliği **neden** kullanman veya kullanmaman gerektiğini kurallarıyla açıklar. Modern C++'ın felsefesini buradan öğrenirsin.
  - C++ Templates: The Complete Guide (Vandevoorde, Josuttis, Gregor): C++'ın en zor ama en güçlü tarafıdır. Derleme zamanında kod üreten sistemleri (Template Magic) anlamanı sağlar.
  - C++ Insights ([cppinsights.io](http://cppinsights.io/)): Yazdığın Modern C++ kodunun (örneğin bir `auto` veya `lambda`), derleyici tarafından arka planda nasıl devasa bir C++ koduna dönüştürüldüğünü gösteren bir web aracıdır. "Büyü" gibi görünen Modern C++ özelliklerinin arkasındaki gerçek mekanizmayı görmeni sağlar.
- **Hands-on / Lab Activity:**
  - [ ] 
- 

---

### 📂 Chapter 6: İleri Seviye Konular ve Sistem Tasarımı

- **Learning Goal:**  
|  |  |  |  |  |
|---|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri** | **Ana Kaynak** | **Yan Kaynak** |
| **Concurrency (Çoklu İş Parçacığı)** | `std::thread`, `mutex`, `async`, `future`, Lock-free yapılar. | İşlemcinin tüm çekirdeklerini güvenli ve çakışmasız (Race Condition olmadan) kullanır. | **C++ Concurrency in Action** (A. Williams) | **CppCon:** Herb Sutter (Concurrent Programming) |
| **Embedded & Low-Level** | Bit manipülasyonu, Endianness, Memory Alignment, Register erişimi. | Donanıma doğrudan hükmeder; veriyi bit seviyesinde en küçük alana sığdırır. | **C++ in Embedded Systems** (A. Mahmutbegović) | **CppCon:** Dan Saks (Embedded C++) |
| **Hata Yönetimi (Robustness)** | Exception safety, `try-catch`, `noexcept`, `std::expected`. | Programın en zor şartlarda dahi çökmeden, kontrollü hata vermesini sağlar. | **Expert C++** (Guy Davidson) | **C++ Software Design** (Klaus Iglberger) |
| **Tasarım Kalıpları (Design)** | Singleton, Factory, Observer ve Pimpl Idiom. | Kodu esnek ve modüler hale getirir; büyük projelerde "Spagetti Kod" oluşumunu engeller. | **C++ Software Design** (Klaus Iglberger) | **CppCon:** Mike Shah (Design Patterns) |
| **Derleme Sistemleri (Build)** | CMake, Ninja, Makefile, Library Linking (Static/Dynamic). | Yazılan kodu profesyonel standartlarda paketler ve farklı sistemlerde derlenebilir kılar. | **Modern CMake** (Online Docs/Videos) | **Jason Turner:** CMake Best Practices |

- **Core Resources:**
  - 📖 **Reading:**  
    - [C++ Concurrency in Action - Anthony Williams](https://drive.google.com/file/d/1xi0TGPqtS2dcs-Gd6ifcTLi0GnWAGlUV/view?usp=drive_link)
    - [C++ in Embedded Systems - Amar Mahmutbegović](https://drive.google.com/file/d/1e36z5ftoGze3rrI0XN4VDDaj_8T-K71E/view?usp=drive_link)
    - [C++ Software Design - Klaus Iglberger](https://drive.google.com/file/d/1QU0h9fSQaHhvL3QMjKktJE5nd1dyiPEt/view?usp=drive_link)
  - 🎥 **Watching:**  [C](https://www.youtube.com/watch?v=8jLOx1hD3_o)ppCon
- **Hands-on / Lab Activity:**
  - [ ] Homework 7 

---

### 📂 Chapter 7: **Optimizasyon ve Debugging**

- **Learning Goal:**  
|  |  |  |  |
|---|---|---|---|
| **Konu Başlığı** | **Detaylı İçerik** | **Öğrenim Hedefleri (Learning Goals)** | **C++ Primer (5th Ed.)** |
| **Temel Veri Tipleri** | Aritmetik tipler (`int`, `double`, `char`), işaretli/işaretsiz (signed/unsigned) kavramı. | Verilerin bellekteki byte karşılıklarını ve donanım seviyesindeki temsilini anlar. | **Chapter 2.1:** Primitive Built-in Types (s. 32-40) |
| **Değişken Tanımlama** | List Initialization `{ }`, atama ve ilk değer atama (initialization) farkı. | Nesnelerin (objects) nasıl yaratıldığını ve "default initialization" risklerini kavrar. | **Chapter 2.2:** Variables (s. 41-47) |
| **Değişken Kapsamı** | Yerel (local) ve global kapsam, iç içe geçmiş (nested) kapsam kuralları. | İsimlerin (names) nerede geçerli olduğunu anlayarak isim çakışmalarını önler. | **Chapter 2.2.4:** Scope of a Name (s. 48-50) |
| **Sabitler ve const** | `const` niteleyicisi, sabit ifadeler ve `constexpr` giriş. | Kodun değişmez kısımlarını koruma altına alarak "Read-Only" bellek mantığını anlar. | **Chapter 2.4:** const Qualifier (s. 59-67) |
| **Tip Dönüşümleri** | Örtülü (implicit) dönüşümler ve veri kaybı (loss of precision) senaryoları. | Tip güvenliğini sağlamayı ve beklenmedik mantıksal hatalardan kaçınmayı öğrenir. | **Chapter 2.1.2:** Type Conversions (s. 35-38) |

- **Core Resources:**
  - 📖 **Reading:**  
    - [Optimized C++ - Kurt Guntheroth](https://drive.google.com/file/d/1xjIKAfhK109nbL9hrhzzcuIhaIXVneWI/view?usp=drive_link)
    - GDB/LLDB Guides
  - 🎥 **Watching:** CppCon
- **Deep Dive (Opsiyonel):**
  - [Forum tartışması, ek makale veya teknik detay linki]
- **Hands-on / Lab Activity:**
  - [ ] Homework 8
- **Checkpoint:**  Project 5
