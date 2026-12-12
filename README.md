# Cüzdanım

Kartların, taksitlerin, harcamaların ve birikimlerin için **sunucusuz** bir kişisel finans uygulaması.
Hesap açmazsın, hiçbir bankaya bağlanmazsın. Verilerin yalnızca kendi cihazında, **senin belirlediğin ana şifreyle şifrelenmiş** olarak durur.

> **Önemli:** Ana şifreni unutursan verilerin kurtarılamaz. Bunu kimse açamaz, biz de dahil. Ara sıra **Ayarlar › Yedek ve veri › Şifreli yedek indir** ile yedek al.

## Ne yapar?

- **Kredi kartları:** sınırsız kart, kesim ve son ödeme günü, bankadaki gibi dönem ekstreleri.
  - Her ekstre bir öncekinin bakiyesini devralır. Ödemeler tarihine göre zamanında, geç ya da ön ödeme sayılır; fazla ödeme ve iade alacak olarak devreder.
  - Faiz son ödeme gününden itibaren gün gün işler: asgarinin ödenmeyen kısmına gecikme, kalanına akdi faiz.
  - Kart eklerken takip başlangıcı ve son ekstreden kalan borç girilir. Böylece önceki taksitler ödenmiş sayılır, sahte gecikme çıkmaz.
  - Her kartta sıradaki ödeme (tarih, tutar, asgari), son ödemeye 3 gün kala hatırlatma, ödeme formunda hazır tutarlar.
  - Asgari ödeme limite göre hesaplanır; aynı limiti paylaşan kartlar için ortak limit seçeneği var.
- **Kredi notu önerisi:** toplam limitin yüzde kaçının dolu olduğunu gösterir. %30'un üstündeysen altına inmek için ne kadar borç kapatman gerektiğini söyler.
- **Sesle ya da tek cümleyle kayıt:** "324 lira kahve, Bonus'tan, Kadıköy'de" dersin ya da yazarsın; tutar, açıklama, kategori, kart, konum, tarih ("dün") ve taksit ("6 taksit") ayrılıp form doldurulur, sen kontrol edip kaydedersin. Cümle cihazda ayrıştırılır; sesi yazıya çevirmeyi telefonun kendi tanıma hizmeti (Android'de Google, iPhone'da Apple) yapar.
- **Gelir ve giderler:**
  - Kategoriler, konum etiketi ve tek dokunuşla iade (taksitli alımda kalan taksitler iptal olur).
  - Daha önce yazdığın bir açıklamayı girince kategori ve kart kendiliğinden seçilir.
  - Maaş, burs gibi düzenli gelirler ve abonelik tespiti.
  - Bütçe, birikim hedefleri ve nakit akışı tahmini.
- **Varlıklar:**
  - Nakit, vadesiz ve vadeli mevduat, para piyasası fonu, fon, hisse, döviz, altın, kripto. Her birinin hangi banka ya da uygulamada durduğu da kaydedilir.
  - Alım-satım geçmişinden ortalama maliyet ve gerçekleşen kâr.
  - Enflasyondan arındırılmış (reel) getiri ve "hemen bozdursan ne kadar eksik alırsın" hesabı.
- **İade:** tamamı ya da bir kısmı (sepetten tek ürün). Tam iadede kalan taksitler iptal olur; kısmi iadede taksitler sürer, iade tutarı ekstreye alacak yazılır.
- **Silmeyi geri al:** silinen her şey 8 saniye içinde geri alınabilir.
- **Takvime aktar:** kart son ödeme günleri, kredi taksitleri ve abonelik yenilemeleri .ics dosyası olarak telefon takvimine eklenir (bir gün önce hatırlatma).
- **Hesaplar arası aktarım:** hesaptan hesaba ya da hesaptan fona, mevduata (ve geri). Bakiyeler ve fonun değeri güncellenir; aktarım gider ya da gelir sayılmaz, silinince geri alınır.
- **Borçlar:** eşit taksitli kredi, KMH ve kişilere borç.
- **Takip ve pozisyonlar:**
  - Döviz, altın ve kripto için canlı fiyat.
  - Spot ve kaldıraçlı futures pozisyonları: stop loss, kâr al ve likidasyon uyarıları.
- **Kuruş:** uygulamanın maskotu. Kart limitini fazla doldurma, boşta bekleyen paranın enflasyonda erimesi, gereksiz tekrarlayan harcamalar gibi önerileri yüzdeleriyle anlatır.

Kuruş'un önerileri ve kredi notu yorumu, girdiğin verilere dayanan **tahmini bilgilerdir, yatırım tavsiyesi değildir**. Kart faizi ve asgari ödeme hesapları da tahminidir; bankanın ekstresi esastır.

## Kullanmaya başlamak

### Telefonda ya da bilgisayarda

1. Uygulamanın adresini aç (GitHub Pages'te yayınlandıysa `https://KULLANICI.github.io/cuzdanim/`).
2. Bir **ana şifre** belirle ve "Kasamı oluştur"a dokun. İstersen önce **"Önce örnek verilerle dene"** ile hiçbir şey kaydetmeden gezinebilirsin.
3. **Ana ekrana ekle:**
   - iPhone: Safari › Paylaş › Ana Ekrana Ekle.
   - Android: Chrome › ⋮ › Uygulamayı yükle.

   Ana ekrana eklenen uygulama çevrimdışı da açılır. Safari, ana ekrana eklenmemiş sitelerin verisini 7 gün kullanılmazsa silebilir; ekleyince bu kural işlemez.

### Eski (Claude üzerindeki) sürümden geçiş

Eski sürümde **Ayarlar › Yedek ve veri › Elle yedek al** ekranındaki metni kopyala. Yeni sürümde iki yol var:
- Kasanı kurduktan sonra **Ayarlar › Yedek ve veri › Eski sürümden metin olarak aktar** ekranına yapıştır.
- Ya da metni `.json` dosyası olarak kaydedip ilk ekrandaki **Yedekten geri yükle** ile seç.

Veriler içe aktarılınca şifrelenir.

### Yeni telefona taşımak

Eski cihazda **Şifreli yedek indir**. Dosyayı (`.cuzdan`) yeni cihaza aktar (bulut, e-posta, AirDrop). Yeni cihazda ilk ekranda **Yedekten geri yükle**'yi seç ve yedeği aldığın zamanki ana şifreyi gir. Yedek dosyası şifreli olduğu için bulutta durması güvenlidir; şifren olmadan okunamaz.

## Gizlilik ve güvenlik

| | |
|---|---|
| **Sunucu** | Yok. Uygulama statik dosyalardan oluşur, verin hiçbir sunucuya gönderilmez. |
| **Saklama** | Tarayıcının IndexedDB deposunda, şifreli. Açık metin hiçbir yere yazılmaz. |
| **Şifreleme** | Veriyi rastgele 256 bitlik bir veri anahtarı AES-GCM ile şifreler. Bu anahtar ana şifreden PBKDF2-SHA256 (600.000 tekrar, 16 bayt rastgele tuz) ile türetilen anahtarla kilitlenir. Her kayıtta yeni, rastgele 12 baytlık IV kullanılır. Anahtarlar yalnızca uygulama açıkken bellekte durur. |
| **Parmak izi / Face ID** | İsteğe bağlı. Cihazın passkey’i (WebAuthn, PRF uzantısı) her doğrulamada aynı gizli değeri üretir; veri anahtarı bu değerden türetilen ikinci bir kilitle de saklanır. Passkey cihazın güvenli donanımında kalır, uygulama görmez. Ana şifre her zaman çalışır; yedek dosyaları yalnız ana şifreyle açılır. Desteklemeyen cihazda seçenek görünmez. |
| **Kilit** | Belirlediğin süre (varsayılan 5 dakika) işlem yapılmazsa ya da uygulama arka planda bu süreyi aşarsa kendiliğinden kilitlenir. Kilitlenince sayfa yeniden yüklenir, çözülmüş veri bellekte kalmaz. |
| **Tek pencere** | Kasa aynı anda yalnız bir pencerede açılır (Web Locks). Kayıtta sürüm denetimi var: başka bir pencere kasayı değiştirdiyse eski veri yenisinin üstüne yazılmaz, uygulama kilitlenir. |
| **Ana şifre** | En az 10 karakter; takım, şehir, klavye dizisi, yıl gibi yaygın kalıplar reddedilir. Parola yöneticileri şifreyi kaydedip doldurabilir. |
| **Yedek** | Kasayla aynı biçimde şifreli bir dosyadır (`.cuzdan`). Açmak için yedeği aldığın zamanki şifre gerekir. |
| **Şifreyi unutmak** | Kurtarma yolu yoktur. Tek seçenek kasayı silip yedekten geri yüklemektir. |
| **Dış istekler** | Yalnızca canlı fiyatları açarsan ve yalnızca fiyat almak için yapılır. Binance'e (kripto, altın) ve Frankfurter'a (Avrupa Merkez Bankası kurları) sadece sembol adları gider (ör. `BTCUSDT`, `USD`). Tutar, bakiye ya da kişisel bilgi gitmez. İsteklerde referrer gönderilmez. |
| **İçerik güvenlik politikası** | Sayfa yalnızca kendi dosyalarını çalıştırır; dış betik, yazı tipi ya da izleyici yoktur. |

**Neye karşı korur?** Telefonun ya da bilgisayarın başkasının eline geçmesi, tarayıcı verisinin kopyalanması, yedek dosyasının sızması.

**Neye karşı korumaz?**
- Cihazına yerleşmiş zararlı yazılım.
- Kilit açıkken telefonunu alan biri.
- Kötü niyetli tarayıcı eklentileri.
- Uygulamayı sunan sitenin değiştirilmiş kod yayınlaması. Bu yüzden uygulamayı güvendiğin bir adresten kullan; istersen kendi GitHub hesabına çatallayıp kendin yayınla.

## Canlı fiyatlar ve sınırlar

| Tür | Kaynak | Not |
|---|---|---|
| Döviz | [Frankfurter](https://frankfurter.dev) (Avrupa Merkez Bankası) | Günlük kur, iş günlerinde güncellenir. |
| Kripto | [Binance](https://www.binance.com) herkese açık API | USDT paritesi × USDT/TRY; USDT doğrudan USDT/TRY. |
| Altın | Binance PAXG (1 ons altına endeksli) × USDT/TRY | Gram ve ons doğrudan hesaplanır. Çeyrek, yarım, tam ve cumhuriyet saf altın gramından hesaplanır; kuyumcu işçiliği dahil değildir. |
| BIST hisseleri, fonlar, gümüş | — | Ücretsiz ve anahtarsız açık bir kaynak olmadığı için bunların fiyatını Varlıklarım'dan elle güncellersin. |

Canlı fiyatlar varsayılan olarak **kapalıdır**. Takip sekmesinden ya da Ayarlar'dan açılır. Uygulama açıkken dakikada bir yenilenir, arka plandayken istek yapmaz.

## Oranlar ve kurallar

Hesaplarda kullanılan yasal parametreler kodda gömülü değil; **Ayarlar › Faiz, enflasyon ve hesap ayarları** bölümünde tarihleriyle görünür ve düzenlenebilir:

- Kredi kartı akdi ve gecikme faizi dilimleri (TCMB azami oranları)
- Asgari ödeme oranları (BDDK, kart limitine göre)
- Faize eklenen KKDF ve BSMV
- Para birimine göre mevduat faizi, stopaj, geçmiş ve beklenen enflasyon

Hazır değerler 11 Aralık 2026 tarihlidir. Mevzuat değişirse buradan güncelle. Kendi değiştirdiğin değerler uygulama güncellense de korunur.

## Geliştirme

Derleme adımı yok: düz HTML, CSS ve ES modülleri. Node yalnızca test ve denetim için gerekir.

```bash
npm install        # yalnızca geliştirme araçları (eslint)
npm start          # http://localhost:8080 adresinde yerel sunucu
npm test           # finans hesapları, şifreleme ve fiyat dönüşüm testleri (node:test)
npm run check      # import denetimi, döngüsel yükleme denetimi ve eslint
```

Web Crypto ve service worker güvenli bağlam ister: `localhost` ya da `https`. Dosyayı doğrudan `file://` ile açmak çalışmaz.

### Yayınlama (GitHub Pages)

Depoyu GitHub'a gönder, **Settings › Pages › Deploy from a branch › main / (root)** seç. Başka bir ayar gerekmez; tüm yollar görelidir.

### Kod düzeni

```
index.html            giriş sayfası, içerik güvenlik politikası
sw.js                 çevrimdışı çalışma (ağ önce, yoksa önbellek)
css/app.css           tüm stiller; açık, koyu ve özel tema değişkenleri
js/main.js            giriş noktası: olayları ve bildirim kanallarını bağlar, kasayı açar
js/vault.js           şifreleme ve IndexedDB (DOM'a dokunmaz, Node'da test edilir)
js/security.js        kilit ekranı, kurulum, otomatik kilit, şifre değiştirme, yedek akışları
js/store.js           uygulama durumu, şema göçü (migrate), kaydetme
js/config.js          sabitler: kategoriler, varlık türleri, oranlar ve yasal kurallar
js/util.js            biçimlendirme, tarih ve renk yardımcıları (bağımlılığı yok)
js/prices.js          canlı fiyat kaynakları
js/quick.js           sesli / tek cümlelik kaydın Türkçe ayrıştırıcısı (DOM'suz, test edilir)
js/notify.js          bildirim altyapısı
js/app.js             render ve commit döngüsü
js/events.js          tıklama, form ve giriş olayları (olay delegasyonu)
js/finance/           saf hesaplar: kartlar ve ekstreler, defter, krediler, düzenli ödemeler,
                      reel getiri, pozisyonlar, öneriler; memo.js veri sürümüne bağlı önbellek
js/ui/                ortak bileşenler ve tema
js/views/             ekranlar ve formlar
tests/                node:test testleri
scripts/              denetim araçları ve ikon üretici
```

**Akış:** bir olay `state`i değiştirir, sonra `commit()` çağrılır. `commit()` önce `save()` yapar: veri sürümü artar, bakiyeler güncellenir, veri şifrelenip kasaya yazılır (art arda gelen yazmalar birleştirilir). Sonra `render()` geçerli ekranı yeniden çizer. Ağır hesaplar (`buildStatements`, `portions`, `subCandidates`) veri değişene kadar önbellekte tutulur. 5.000 hareketlik veride ana ekran yaklaşık 15 ms'de çizilir.

### Katkı

- Hesaplara dokunan her değişiklik için `tests/` altına bilinen bir örnekle test ekle.
- `npm test` ve `npm run check` temiz geçmeli.
- Kullanıcıya görünen metinler Türkçe ve sade olmalı. Sayıdan sonra ek gerektiren cümlelerden kaçın ("%36’sı" yerine "%36 dolu" gibi).
- Yeni bir dış bağlantı (fiyat kaynağı vb.) eklersen `index.html`'deki `connect-src` listesine ekle ve README'deki gizlilik tablosunu güncelle.

## Yol haritası

- Hesapsız bir BIST ve TEFAS fon fiyatı kaynağı
- Banka ekstresi (CSV, PDF) içe aktarma
- İsteğe bağlı, uçtan uca şifreli cihazlar arası eşitleme
- Ekran okuyucu ve klavye ile kullanım için erişilebilirlik iyileştirmeleri

## Lisans

[MIT](LICENSE)
