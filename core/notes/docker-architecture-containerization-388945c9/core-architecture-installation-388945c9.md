---

# What is Container Concept?

### Virtual Machine

Sanal makine, fiziksel bir sunucunun kaynaklarını (CPU, RAM, Disk) donanım seviyesinde bölerek, üzerinde tamamen bağımsız birer işletim sistemi çalıştırmanı sağlayan bir teknolojidir. Bu bölme işlemini **Hypervisor** adı verilen bir katman yönetir.

- **Nasıl Çalışır?:** Ana bilgisayarının (Host OS) üzerinde bir Hypervisor çalışır. Bu Hypervisor üzerinde oluşturduğun her bir VM için **ayrı bir Misafir İşletim Sistemi (Guest OS)** kurman gerekir. Örneğin, Windows bilgisayarında Linux çalıştırmak için VMware veya VirtualBox ile yeni bir VM oluşturduğunda, o VM kendi çekirdeğine (kernel) ve gigabaytlarca işletim sistemi dosyasına sahip olur.
- **Dezavantajı:** Sırf küçücük bir uygulamayı çalıştırmak için bile arkada koca bir işletim sisteminin ayağa kalkması gerekir. Bu da ciddi bir RAM, CPU ve disk israfıdır. Ayrıca sistemin açılması dakikalar sürebilir.

### Container

Konteyner, uygulamanın kendisini, çalışması için gereken tüm kütüphaneleri, bağımlılıkları ve konfigürasyonları tek bir paket haline getiren, ancak sanal makineler gibi kendi işletim sistemini barındırmayan **yazılımsal bir izolasyon teknolojisidir**.

- **Nasıl Çalışır?:** Konteynerler, ana bilgisayarın (Host OS) işletim sistemi **çekirdeğini (Kernel) ortaklaşa kullanır**. Docker gibi bir konteyner motoru, işletim sistemi seviyesinde sanallaştırma yaparak süreçleri (process) birbirinden izole eder.
- **Avantajı:** İçinde ekstra bir işletim sistemi yükü olmadığı için bir konteyner sadece birkaç megabayt boyutundadır. Donanımı doğrudan kullandığı için performansı çok yüksektir ve milisaniyeler içinde (bir terminal penceresi açar gibi) ayağa kalkar.

| **Özellik** | **Sanal Makine (VM)** | **Konteyner (Docker)** |
|---|---|---|
| **Sanallaştırma Katmanı** | Donanım Seviyesinde (Hypervisor) | İşletim Sistemi Seviyesinde (Container Engine) |
| **İşletim Sistemi** | Her VM'in kendi **Guest OS**'i vardır. | Ana makinenin **Host OS** çekirdeğini paylaşır. |
| **Boyut** | Gigabaytlarca (GB) yer kaplar. | Megabaytlarca (MB) yer kaplar. |
| **Açılış Süresi** | Dakikalar sürer. | Milisaniyeler / Saniyeler sürer. |
| **Performans** | Hypervisor yükü nedeniyle biraz daha yavaştır. | Yerel (Native) hıza çok yakındır, hafiftir. |
| **İzolasyon** | Tam donanımsal izolasyon (Çok Güvenli). | Süreç (Process) seviyesinde izolasyon (Güvenli). |

Sanal makineler donanımı taklit ederken (emülasyon/sanallaştırma), Docker aslında Linux çekirdeğinin halihazırda sahip olduğu iki temel özelliği kullanır:

1. **Namespaces:** Uygulamanın processes, network, mount points gibi kaynakları görmesini izole eder (Uygulama kendini sistemde yapayalnız zanneder). Sistem üzerinde çalışan process’leri birbirlerinden izole etmeye yarar.
2. **Cgroups (Control Groups):** Uygulamanın ne kadar CPU, RAM veya I/O kullanabileceğini sınırlandırır. 2007 senesinde Google mühendisleri tarafından geliştirildi.  

Konteyner dediğin şey, aslında bu iki çekirdek özelliğinin bir araya getirilip paketlenmiş halinden başka bir şey değildir. Bu yüzden çok hafif ve çok hızlıdır.

# Docker

Docker, **Solomon Hykes** ve **Sebastian Pahl**'ın "Platform as a Service" (PaaS) altyapısı sağlamak amacıyla kurduğu **dotCloud** adlı firmada, Linux konteyner teknolojilerini daha efektif yönetebilmek için şirket içi bir araç olarak geliştirildi. İsmini İngilizcede limanlarda konteynerleri gemilere yükleyip indiren işçilerden alan bu uygulama, yazılım dünyasında tam olarak aynı taşıma ve paketleme işlevini üstlenerek **2013** yılında açık kaynak kodlu (open-source) olarak yayınlandı. İlk başlarda altyapıda LXC (Linux Containers) teknolojisine bağımlı olan Docker, **2014 Haziran** ayında yayınlanan 1.0 versiyonuyla birlikte bu bağımlılığı tamamen ortadan kaldırdı; tüm mimariyi **Go dili** ile sıfırdan inşa ederek bağımsız, standart ve devrimsel bir konteyner motoru haline geldi.

**Docker**, uygulamalarını tüm bağımlılıkları (kütüphaneler, yapılandırma dosyaları, ortam değişkenleri vb.) ile birlikte **konteyner (container)** adı verilen izole ve hafif paketlere koymanı, bu sayede her bilgisayarda *birebir aynı şekilde* çalıştırmanızı sağlayan açık kaynaklı bir platformdur.

Yazılım dünyasındaki en büyük klişelerden biri olan **"Ama benim bilgisayarımda çalışıyordu!"** sorununu kökten çözer. Docker sayesinde projen kendi bilgisayarında, test sunucusunda veya canlı (production) ortamda işletim sistemi fark etmeksizin (Windows, Mac, Linux) her zaman aynı performansta ve hatasız çalışır.

Docker mimarisini ve çalışma mantığını anlamak için şu üç kavramı bilmen yeterlidir:

- **Dockerfile:** Uygulamanın ayağa kalkması için gerekli adımları (hangi işletim sistemi tabanı kullanılacak, hangi kütüphaneler kurulacak, hangi kodlar kopyalanacak) adım adım yazdığın bir **tarif reçetesidir**.
- **Image (İmaj):**  `Dockerfile` şablonunun derlenmiş, çalışmaya hazır, salt okunur (read-only) bir **anlık görüntüsüdür (snapshot)**. Tıpkı bir sınıf (class) yapısı gibidir; kendi başına canlı bir fonksiyonu yoktur ama konteynerlerin basılacağı kalıptır.
- **Container (Konteyner):** İmaj kalıbının canlanmış, çalışan bir **nesnesidir (instance)**. İçinde uygulamanın bizzat koştuğu, dış dünyadan izole edilmiş canlı süreçtir (process).

Docker ismini ve logosunu küresel taşımacılık sektöründen alır. Eskiden limanlarda çuvallar, kasalar ve dökme yükler gemilere yüklenirken her malın şekli farklı olduğu için yerleştirmek bir işkenceydi, mallar birbirine zarar verirdi. Sonra **Standart Konteynerler** icat edildi. İçinde ne olduğu önemsizdi (ister kahve, ister araba parçası); konteynerin boyutu standart olduğu için gemiler, tırlar ve vinçler onu nasıl taşıyacağını çok iyi biliyordu.

Docker da tam olarak bunu yazılıma uyarlar: Uygulamanın C++, Python, Node.js veya bir veri tabanı olması Docker Engine için fark etmez. Standart bir Docker konteynerine girdiğinde, her sunucu onu aynı şekilde çalıştırabilir.

Neden Docker Kullanılmalı?

- **Hız ve Hafiflik:** Sanal makineler (VM) gibi arkada koca bir işletim sistemi çalıştırmaz. Saniyeler içinde başlar, RAM ve CPU'yu sadece ihtiyacı kadar tüketir.
- **Mükemmel Taşınabilirlik (Portability):** Lokalinde geliştirdiğin kodun, sunucuya çıktığında bağımlılık veya versiyon uyumsuzluğu yüzünden patlama ihtimalini sıfıra indirir.
- **Temiz Çevre:** Bilgisayarına onlarca farklı veri tabanı, dil versiyonu kurup işletim sistemini kirletmene gerek kalmaz. İşin bitince konteyneri silersin, bilgisayarın tertemiz kalır.

## Docker Engine

![](core/assets/388945c9dc4380518321c5ecd5b18076/01.png)

### Docker Deamon

Docker mimarisinin **kalbi, beyni ve mutfağıdır**. Arka planda sürekli çalışan bir servis (system daemon) sürecidir.

- **Görevi Nedir?:** Konteynerlerin yaratılması, çalıştırılması, durdurulması, imajların (image) internetten indirilmesi, network yapılandırmaları ve disk alanlarının (volume) yönetilmesi gibi tüm ağır ve gerçek işleri bu arkadaş yapar.
- **Nasıl Çalışır?:** Doğrudan işletim sisteminin çekirdeğiyle (kernel) konuşur. Kendisine bir emir gelmediği sürece arkada sessizce bekler ve sistemi izler.

### **Docker REST API**

Docker Daemon ile dış dünya arasındaki **köprüdür**. Daemon'ın dışarıyla konuşabilmesi için sunduğu standart bir arayüzdür (interface).

- **Görevi Nedir?:** Docker Daemon doğrudan insan dilinden anlamaz. Ona ne yapması gerektiğini söylemek için HTTP istekleri (REST API) kullanılır.
- **Nasıl Çalışır?:** Örneğin bir konteyner başlatılmak istendiğinde, Docker Daemon'a `POST /containers/create` gibi bir API çağrısı gönderilir. Daemon bu isteği alır, doğrular ve işlemi gerçekleştirir. Sadece Docker CLI değil, yazdığın özel bir kod veya üçüncü parti arayüzler de bu API üzerinden Docker'ı kontrol edebilir.

### Docker CLI (`docker`)

Bizim terminale yazdığımız, insanla Docker'ı buluşturan **komut satırı arayüzüdür (Client)**.

- **Görevi Nedir?:** Kullanıcının Docker ile etkileşime girmesini sağlar. Terminale yazdığın `docker run`, `docker ps`, `docker build` gibi tüm komutlar Docker CLI'a aittir.
- **Nasıl Çalışır?:** Sen terminale `docker run ubuntu` yazdığında, CLI bu komutu alır, arkada Docker REST API'nin anlayacağı bir HTTP isteğine dönüştürür ve Docker Daemon'a postalar. Yani CLI aslında işi kendisi yapmaz, sadece Daemon'a emir ileten bir elçidir.

Büyük Resim: Bir Komut Yazdığında Arkada Ne Döner?

Terminale gelip `docker run hello-world` yazdığında şu süreç işler:

1. **Docker CLI:** Yazdığın komutu yakalar. Bunu bir REST API çağrısına dönüştürür.
2. **Docker REST API:** Bu çağrıyı alır ve güvenli bir şekilde arka plandaki Docker Daemon'a iletir.
3. **Docker Daemon:** "Hah, bana bir konteyner ayağa kaldırma emri geldi" der. Bilgisayarında `hello-world` imajı var mı diye bakar. Yoksa internetten (Docker Hub) indirir, işletim sistemi çekirdeğine (Kernel) Namespaces ve Cgroups talimatlarını vererek konteyneri milisaniyeler içinde ayağa kaldırır.

## Image & Container

### Docker Image

Uygulamanın çalışması için gereken kodları, çalışma ortamını (runtime), sistem araçlarını ve kütüphaneleri içeren, **salt okunur (read-only)**, statik bir dosyadır.

- **Değiştirilemez (Immutable):** Bir imajı oluşturduktan (build ettikten) sonra onun içindeki bir dosyayı doğrudan değiştiremezsin. Değişiklik yapmak istiyorsan yeni bir imaj basman gerekir.
- **Katmanlı Yapı (Layers):** İmajlar üst üste binen dosya katmanlarından oluşur. Örneğin en altta küçük bir Linux katmanı, üstünde Python katmanı, en üstte ise senin kaynak kodlarının katmanı yer alır.
- **Hareketsizdir:** Bilgisayarındaki bir `.exe` veya `.iso` kurulum dosyası gibi diskte öylece durur; kendi başına CPU veya RAM tüketmez.

### Docker Container

Bir Docker imajının **canlanmış, çalışan ve aktif olan örneğidir (instance)**.

- **Okunabilir ve Yazılabilir (Read-Write Layer):** Bir imajı çalıştırdığında (yani konteyner haline getirdiğinde), Docker o salt okunur imaj katmanlarının en üstüne incecik bir **yazılabilir katman (Container Layer)** ekler. Konteyner içinde dosya oluşturduğunda veya sildiğinde aslında sadece bu en üstteki geçici katmanda işlem yaparsın. Alttaki orijinal imaj asla bozulmaz.
- **Canlıdır ve Geçicidir (Ephemeral):** Konteyner çalışırken RAM ve CPU tüketir. İşin bittiğinde konteyneri silersen, o en üst katmana yazdığın tüm veriler de (eğer bir disk birimi/volume bağlamadıysan) konteynerle birlikte yok olur.
- **Yeniden Üretilebilirlik:** Elindeki tek bir imaj kalıbından, bilgisayarında aynı anda tamamen izole çalışan 10, 50 veya 100 tane farklı konteyner ayağa kaldırabilirsin.

| **Özellik** | **Docker Image (İmaj)** | **Docker Container (Konteyner)** |
|---|---|---|
| **Durum** | Statik, cansız (Diskteki dosya) | Dinamik, canlı (Çalışan süreç/process) |
| **Erişim Türü** | Salt Okunur (Read-Only) | Okunabilir ve Yazılabilir (Read-Write) |
| **Kaynak Tüketimi** | Sadece diskte yer kaplar. | CPU, RAM ve Network kaynakları tüketir. |
| **Yaşam Döngüsü** | `docker build` ile üretilir veya Docker Hub'dan çekilir. | `docker run` veya `docker start` ile hayata başlar, durdurulabilir ve silinebilir. |
| **Benzetme** | Yemek Tarifi / Mimari Plan / OOP Class | Gerçek Yemek / Gerçek Ev / OOP Object |
