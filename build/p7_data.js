// ---------- veri: modüller, SM parçacıkları, sınavlar ----------
var MODULES = [
  {id:"m0", n:"0", t:"Masterclass günü: ne yapacaksınız", min:8},
  {id:"m1", n:"1", t:"Maddenin yapısı ve ölçekler", min:12},
  {id:"m2", n:"2", t:"Standart Model", min:18},
  {id:"m3", n:"3", t:"LHC ve enerji", min:15},
  {id:"m4", n:"4", t:"Parçacıklar madde ile nasıl etkileşir: dedektör türleri", min:18},
  {id:"m5", n:"5", t:"CMS dedektörü ve parçacık imzaları", min:15},
  {id:"m6", n:"6", t:"Manyetik alanda izler: yük ve momentum", min:15},
  {id:"m7", n:"7", t:"Görünmeyeni görmek: nötrinolar ve kayıp enerji", min:12},
  {id:"m8", n:"8", t:"Değişmez kütle", min:20},
  {id:"m9", n:"9", t:"W, Z, Higgs ve rezonanslar", min:18},
  {id:"m10", n:"10", t:"Olay laboratuvarı", min:25},
  {id:"m11", n:"11", t:"Sonuçları yorumlama", min:18},
  {id:"final", n:"F", t:"Final sınavı ve tamamlama belgesi", min:15},
  {id:"teacher", n:"Ö", t:"Öğretmen yolu: günü planlamak ve yönetmek", min:30}
];
var SHORT = ["m0", "m5", "m6", "m7", "m8", "m10"];  // pre-masterclass short path

var SM = [
  {s:"u", n:"yukarı (up)", c:"q", m:"≈ 2,2 MeV/c²", q:"+2/3", sp:"1/2", g:"Kuark · 1. nesil", note:"Protonda iki, nötronda bir tane bulunur."},
  {s:"c", n:"tılsım (charm)", c:"q", m:"≈ 1,27 GeV/c²", q:"+2/3", sp:"1/2", g:"Kuark · 2. nesil", note:"J/ψ mezonu bir c kuarkı ile karşıtından (c <span class='bar'>c</span>) oluşur."},
  {s:"t", n:"üst (top)", c:"q", m:"≈ 172,6 GeV/c²", q:"+2/3", sp:"1/2", g:"Kuark · 3. nesil", note:"Bilinen en ağır temel parçacık; hadron oluşturmaya fırsat bulmadan bozunur."},
  {s:"g", n:"gluon", c:"b", m:"0", q:"0", sp:"1", g:"Ayar bozonu", note:"Güçlü etkileşimi taşır; kendisi de renk yükü taşır."},
  {s:"H", n:"Higgs bozonu", c:"h", m:"125,1 GeV/c²", q:"0", sp:"0", g:"Skaler bozon", note:"2012'de ATLAS ve CMS tarafından keşfedildi. Masterclass'ta H → ZZ* → 4 lepton. Yıldız, Z'lerden en az birinin 'sanal' (kütle kabuğu dışında) olduğunu gösterir: o lepton çiftinin kütlesi 91 GeV'den belirgin biçimde küçüktür."},
  {s:"d", n:"aşağı (down)", c:"q", m:"≈ 4,7 MeV/c²", q:"−1/3", sp:"1/2", g:"Kuark · 1. nesil", note:"Protonda bir, nötronda iki tane bulunur."},
  {s:"s", n:"garip (strange)", c:"q", m:"≈ 93 MeV/c²", q:"−1/3", sp:"1/2", g:"Kuark · 2. nesil", note:"Kaon gibi garip parçacıkların içinde bulunur."},
  {s:"b", n:"alt (bottom)", c:"q", m:"≈ 4,18 GeV/c²", q:"−1/3", sp:"1/2", g:"Kuark · 3. nesil", note:"Υ mezonu bir b kuarkı ile karşıtından (b <span class='bar'>b</span>) oluşur."},
  {s:"γ", n:"foton", c:"b", m:"0", q:"0", sp:"1", g:"Ayar bozonu", note:"Elektromanyetik etkileşimi taşır. CMS'te (dönüşmemişse): iz yok, ECAL'de enerji."},
  null,
  {s:"e", n:"elektron", c:"l", m:"0,511 MeV/c²", q:"−1", sp:"1/2", g:"Lepton · 1. nesil", note:"Atomların elektron bulutunu oluşturur. CMS'te: iz + ECAL'de enerji."},
  {s:"μ", n:"müon", c:"l", m:"105,7 MeV/c²", q:"−1", sp:"1/2", g:"Lepton · 2. nesil", note:"Elektronun ≈ 207 kat ağır kuzeni. CMS'te genellikle bütün katmanları geçip müon odalarına ulaşır."},
  {s:"τ", n:"tau", c:"l", m:"≈ 1,777 GeV/c²", q:"−1", sp:"1/2", g:"Lepton · 3. nesil", note:"En ağır lepton; iz sürücüye ulaşmadan bozunur."},
  {s:"Z", n:"Z bozonu", c:"b", m:"91,19 GeV/c²", q:"0", sp:"1", g:"Ayar bozonu", note:"Zayıf etkileşimi taşır. Masterclass'ta Z → ee ve Z → μμ."},
  null,
  {s:"ν<sub>e</sub>", n:"elektron nötrinosu", c:"l", m:"Bu çeşninin tek bir kütlesi yoktur", q:"0", sp:"1/2", g:"Lepton · 1. nesil", note:"Elektrik ve renk yükü yoktur; CMS'te olası varlığı kayıp enine momentumdan çıkarılır. Her nötrino çeşnisi kütle durumlarının bir karışımıdır. Deneyler kütle karelerinin farklarını ölçtü; mutlak kütle ölçeği hâlâ belirleniyor."},
  {s:"ν<sub>μ</sub>", n:"müon nötrinosu", c:"l", m:"Bu çeşninin tek bir kütlesi yoktur", q:"0", sp:"1/2", g:"Lepton · 2. nesil", note:"Elektrik ve renk yükü yoktur. Her nötrino çeşnisi kütle durumlarının bir karışımıdır. Deneyler kütle karelerinin farklarını ölçtü; mutlak kütle ölçeği hâlâ belirleniyor."},
  {s:"ν<sub>τ</sub>", n:"tau nötrinosu", c:"l", m:"Bu çeşninin tek bir kütlesi yoktur", q:"0", sp:"1/2", g:"Lepton · 3. nesil", note:"Elektrik ve renk yükü yoktur. Her nötrino çeşnisi kütle durumlarının bir karışımıdır. Deneyler kütle karelerinin farklarını ölçtü; mutlak kütle ölçeği hâlâ belirleniyor."},
  {s:"W", n:"W bozonu", c:"b", m:"80,37 GeV/c²", q:"±1", sp:"1", g:"Ayar bozonu", note:"Zayıf etkileşimi taşır; elektrik yüklüdür. Masterclass'ta W → eν ve W → μν."},
  null
];

// Her soru: q = soru, o = [[seçenek, neden], ...], a = doğru seçeneğin sırası (0'dan)
var QUIZ = {
m0: [
 {q:"Veri analizinde bir bilgisayarda kaç öğrenci çalışır?", a:1, o:[
  ["Tek öğrenci","Analiz çiftler halinde yapılır; tek başına çalışmak önerilmez."],
  ["İki öğrenci","Doğru: iki öğrenci bir bilgisayarda birlikte çalışır."],
  ["Dört öğrenci","Grup bu kadar büyük değildir; her çift kendi dosyasıyla çalışır."],
  ["Bütün sınıf tek bilgisayarda","Her çiftin kendi bilgisayarı ve veri dosyası vardır."]]},
 {q:"iSpy-webgl ne işe yarar?", a:0, o:[
  ["Olayları dedektör içinde üç boyutlu gösterir","Doğru: iSpy bir olay görüntüleyicidir."],
  ["Bütün grupların sonuçlarını birleştirir","Bu CIMA'nın işidir."],
  ["CERN ile videokonferans bağlantısı kurar","Videokonferans ayrı bir bağlantıyla yapılır."],
  ["LHC demetlerini kontrol eder","Masterclass araçları hızlandırıcıyla ilgili değildir; yalnızca kaydedilmiş veriyi gösterir."]]},
 {q:"Bir çiftin incelediği veri dosyasında kaç olay vardır?", a:2, o:[
  ["10","Bu çok az olurdu; dosya daha büyüktür."],
  ["1000","60–90 dakikada bu kadar olay incelenemez."],
  ["100","Doğru: her çifte 100 olaylık bir dosya verilir."],
  ["Bir milyon","Bu sayıda olay ancak bilgisayar programlarıyla işlenebilir."]]},
 {q:"“Her olay bir adaydır” sözü ne anlama gelir?", a:3, o:[
  ["Olayların çoğu sahtedir","Olaylar gerçek çarpışmalardır; aday sözü kesinlik derecesini anlatır."],
  ["Yalnızca adayların olayları sayılır","Bu sözün seçimle ilgisi yoktur."],
  ["Her olay kesinlikle W, Z ya da Higgs'tir","Tam tersine: tek bir olaydan kesin karar verilemez."],
  ["Tek bir olay bir parçacığı kanıtlamaz; çok olay birleşince desen ortaya çıkar","Doğru: biz “W olabilir” deriz; kanıt istatistikten gelir."]]},
 {q:"Günün sonundaki videokonferansta ne yapılır?", a:1, o:[
  ["Yeni veri dosyaları indirilir","Analiz videokonferanstan önce biter."],
  ["Sonuçlar CERN'deki moderatörler ve başka okullarla tartışılır","Doğru: birleşik sonuçlar paylaşılır, sorular sorulur."],
  ["Sınav yapılır","Videokonferans bir sınav değil, bir tartışmadır."],
  ["Dedektör canlı olarak çalıştırılır","Masterclass'ta daha önce kaydedilmiş veri kullanılır."]]}
],
m1: [
 {q:"Büyükten küçüğe doğru sıralama hangisi?", a:2, o:[
  ["atom → molekül → çekirdek → kuark → nükleon","Molekül atomlardan oluşur, kuark da nükleonun içindedir; sıra karışık."],
  ["çekirdek → atom → nükleon → molekül → kuark","Çekirdek atomun içindedir; sıra karışık."],
  ["molekül → atom → çekirdek → nükleon → kuark","Doğru: moleküllerden oluşan bir maddede her basamak bir sonrakini içerir."],
  ["kuark → nükleon → çekirdek → atom → molekül","Bu küçükten büyüğe sıralamadır."]]},
 {q:"Bir atomun boyutu yaklaşık ne kadardır?", a:0, o:[
  ["≈ 10⁻¹⁰ m","Doğru: atomun elektron bulutunun boyutu bu mertebededir."],
  ["≈ 10⁻¹⁵ m","Bu bir proton ya da nötronun boyutudur."],
  ["≈ 10⁻⁶ m","Bu bir bakterinin boyutu mertebesindedir; atomdan çok büyüktür."],
  ["≈ 10⁻¹⁸ m","Bu, kuark ve elektronun boyutu için ölçülen üst sınırdır."]]},
 {q:"Daha küçük yapıları görmek için neden daha yüksek enerji gerekir?", a:3, o:[
  ["Çünkü küçük yapılar daha sıcaktır","Sıcaklığın burada bir rolü yoktur."],
  ["Çünkü dedektörler büyük enerjide daha ucuzdur","Maliyetle değil, fizikle ilgili bir zorunluluktur."],
  ["Çünkü küçük parçacıklar daha ağırdır","Boyut ve kütle arasında böyle basit bir ilişki yoktur."],
  ["Çünkü dalga boyu λ = h/p ile momentum arttıkça kısalır","Doğru: kısa dalga boyu küçük ayrıntıyı çözebilir."]]},
 {q:"Proton ve nötrona birlikte ne ad verilir?", a:1, o:[
  ["Lepton","Leptonlar elektron, müon, tau ve nötrinolardır."],
  ["Nükleon","Doğru: çekirdeği oluşturan parçacıklara nükleon denir."],
  ["Bozon","Proton ve nötron spini 1/2 olan fermiyonlardır."],
  ["Kuark","Proton ve nötron kuarklardan oluşur; kendileri kuark değildir."]]}
],
m2: [
 {q:"Her çeşniyi bir kez sayarsak kaç kuark ve lepton çeşnisi vardır?", a:2, o:[
  ["6","Yalnızca 6 kuark ya da yalnızca 6 lepton vardır; toplam bundan fazladır."],
  ["4","Bu, kuvvetlerin sayısıdır."],
  ["12","Doğru: 6 kuark ve 6 lepton."],
  ["17","Bu, Higgs ve ayar bozonları dahil temel parçacık çeşidi sayısına yakındır; fermiyon sayısı değildir."]]},
 {q:"Zayıf etkileşimi hangi parçacıklar taşır?", a:0, o:[
  ["W⁺, W⁻ ve Z","Doğru: zayıf etkileşimin ayar bozonları bunlardır."],
  ["Foton","Foton elektromanyetik etkileşimi taşır."],
  ["Gluon","Gluon güçlü etkileşimi taşır."],
  ["Higgs bozonu","Higgs kütle mekanizmasıyla ilgilidir, zayıf etkileşimin taşıyıcısı değildir."]]},
 {q:"Hangi temel kuvvet Standart Model'de yer almaz?", a:3, o:[
  ["Güçlü","Güçlü etkileşim SM'nin parçasıdır (gluonlar)."],
  ["Elektromanyetik","Elektromanyetik etkileşim SM'nin parçasıdır (foton)."],
  ["Zayıf","Zayıf etkileşim SM'nin parçasıdır (W, Z)."],
  ["Kütleçekim","Doğru: kütleçekimi genel görelilik anlatır; SM'ye henüz katılamadı."]]},
 {q:"Higgs bozonunun spini kaçtır?", a:1, o:[
  ["1/2","Temel kuark ve leptonların spini 1/2'dir."],
  ["0","Doğru: Higgs, spini 0 olan bilinen tek temel parçacıktır."],
  ["1","Standart Model'in ayar bozonlarının spini 1'dir."],
  ["2","Spini 2 olan bir parçacık (graviton) varsayımsaldır ve gözlenmedi."]]},
 {q:"Aşağıdakilerden hangisi Standart Model'in yanıtlayamadığı sorulardandır?", a:2, o:[
  ["Elektron neden negatif yüklüdür?","Yük işaretleri bir adlandırma geleneğidir; SM'nin açık sorusu değildir."],
  ["Proton neden uud'dan oluşur?","Protonun kuark içeriğini SM'nin güçlü etkileşim kısmı açıklar."],
  ["Evrende madde neden karşıt maddeden fazladır?","Doğru: bu fark SM ile açıklanamıyor."],
  ["Foton neden kütlesizdir?","SM bunu açıklar: foton Higgs mekanizmasında kütle kazanmaz."]]}
],
m3: [
 {q:"1 TeV kaç GeV'dir?", a:3, o:[
  ["10","Ön ekler 1000'er kat artar, 10'ar değil."],
  ["100","Ön ekler 1000'er kat artar."],
  ["1 000 000","Bu 1 TeV'nin MeV cinsinden değeridir."],
  ["1000","Doğru: T = 10¹², G = 10⁹."]]},
 {q:"Z bozonunun kütlesinin “91,19 GeV” diye enerji birimiyle yazılabilmesinin nedeni nedir?", a:0, o:[
  ["E = mc² ile kütle ve enerji birbirine karşılık gelir","Doğru: kütle GeV/c² ile, c = 1 alınınca GeV ile yazılır."],
  ["Z bozonunun kütlesi yoktur","Z ağırdır: protondan ≈ 97 kat ağır."],
  ["Bir parçacığın kütlesi ile toplam enerjisi her zaman aynı sayısal değere sahiptir","c = 1 birimlerinde toplam enerji, kütleye yalnızca parçacığın durgun çerçevesinde eşittir."],
  ["LHC'de kütle ölçülemez","Değişmez kütle hesabıyla ölçülür (Modül 8)."]]},
 {q:"Protonun değerlik kuarkları hangileridir?", a:1, o:[
  ["udd","Bu nötronun kuark içeriğidir."],
  ["uud","Doğru: iki u ve bir d; yük +2/3 + 2/3 − 1/3 = +1."],
  ["uuu","Bu yük +2 verirdi; proton +1 yüklüdür."],
  ["u<span class='bar'>d</span>","Bir kuark ve bir karşıt kuark mezon oluşturur; proton bir baryondur."]]},
 {q:"Belirli bir sert saçılmada neden 13,6 TeV'nin tamamı yeni parçacık üretmek için kullanılamaz?", a:2, o:[
  ["Çünkü enerji korunmaz","Enerji her zaman korunur."],
  ["Çünkü dedektör enerjinin yarısını soğurur","Dedektör çarpışmadan sonraki ürünleri ölçer; üretimi etkilemez."],
  ["Çünkü çarpışan kuark ve gluonlar protonun enerjisinin yalnızca bir kısmını taşır","Doğru: sert saçılma protonların bileşenleri arasında olur."],
  ["Çünkü protonlar çarpışmadan önce yavaşlar","Demetler çarpışma noktasına tam enerjiyle gelir."]]}
],
m4: [
 {q:"Nötrino madde ile hangi etkileşimle etkileşir?", a:3, o:[
  ["Elektromanyetik","Nötrinonun elektrik yükü yoktur."],
  ["Güçlü","Nötrino bir lepton olduğundan güçlü etkileşime girmez."],
  ["İyonlaşma","İyonlaşma bir dedektör sürecidir. Nötrino sıradan bir yüklü parçacık izi bırakmaz."],
  ["Zayıf","Doğru: bu yüzden dedektörden neredeyse her zaman iz bırakmadan geçer."]]},
 {q:"Yüksek enerjili bir foton madde içinde en çok hangi yolla etkileşir?", a:1, o:[
  ["Fotoelektrik olay","Fotoelektrik olay düşük enerjilerde baskındır."],
  ["Elektron–pozitron çifti üretimi","Doğru: yüksek enerjide baskın olan süreç budur ve sağanak başlatır."],
  ["İyonlaşma izi bırakarak","Foton yüksüzdür, iz sürücüde iz bırakmaz."],
  ["Nükleer etkileşim","Bu süreç hadronlar için önemlidir."]]},
 {q:"Bir kalorimetre ne ölçer?", a:0, o:[
  ["Parçacığı durdurarak enerjisini","Doğru: kalibre edilmiş sağanak sinyali gelen enerjiyle orantılıdır."],
  ["İzin kıvrımından yükü","Bu iz sürücünün işidir."],
  ["Parçacığın ömrünü","Kalorimetre ömür ölçmez."],
  ["Yalnızca nötrinoların enerjisini","Nötrinolar kalorimetrede de durmaz."]]},
 {q:"Fotoçoğaltıcı tüp (PMT) ne yapar?", a:2, o:[
  ["Manyetik alan üretir","Bu solenoidin işidir."],
  ["Proton demetlerini çarpışmadan önce hızlandırır","Demetleri LHC hızlandırır. Fotoçoğaltıcı ise ışık sinyalini güçlendirmek için tüpün içindeki elektronları hızlandırıp çoğaltır."],
  ["Zayıf ışığı elektrona çevirip bu elektronları basamak basamak çoğaltır","Doğru: fotokatot ve dinotlarla ölçülebilir bir akım elde edilir."],
  ["Gaz iyonlarını sayar","Bu bir gazlı dedektörün işidir."]]},
 {q:"Georges Charpak 1992 Nobel Fizik Ödülü'nü hangi dedektör için aldı?", a:1, o:[
  ["Kabarcık odası","Kabarcık odası daha eski bir dedektördür ve Charpak'a ait değildir."],
  ["Çok telli orantılı oda","Doğru: çok sayıda anot teliyle geniş alanda hızlı iz ölçümü sağlar."],
  ["Silisyum piksel dedektör","Charpak'ın ödülü gazlı dedektörler içindir."],
  ["Kurşun tungstat kalorimetre","Bu, CMS ECAL'inin malzemesidir; ödülle ilgisi yoktur."]]}
],
m5: [
 {q:"Elektron ile fotonu hangi katman ayırt eder?", a:0, o:[
  ["İz sürücü","Doğru: elektronun genellikle ECAL birikimiyle eşleşen bir izi vardır; dönüşmemiş fotonun yoktur. İkisi de ECAL'de durur."],
  ["HCAL","İkisi de HCAL'e pek ulaşmaz."],
  ["Müon odaları","İkisi de müon odalarına ulaşmaz."],
  ["Solenoid","Solenoid ölçüm yapmaz, alan üretir."]]},
 {q:"Müon odaları neden en dıştadır?", a:3, o:[
  ["Çünkü müonlar çok hafiftir","Müon elektrondan ≈ 207 kat ağırdır."],
  ["Çünkü müon odaları en pahalı katmandır","Yerleşimi maliyet değil fizik belirler."],
  ["Çünkü müonlar yalnızca orada oluşur","Bu alıştırmadaki müonların çoğu çarpışma noktasının yakınındaki bozunumlardan gelir."],
  ["Çünkü müonlar kalorimetrelerde genellikle görece az enerji kaybedip dış odalara ulaşır","Doğru: hadronların çoğu enerjisini daha önce bırakır, ama bazıları daha ileri gidebilir."]]},
 {q:"CMS ECAL hangi malzemeden yapılmıştır?", a:2, o:[
  ["Pirinç ve plastik sintilatör","Bu, HCAL'in fıçı ve uç kapak bölümlerinin malzemesidir."],
  ["Silisyum","Bu iz sürücünün malzemesidir."],
  ["Kurşun tungstat (PbWO₄) kristalleri","Doğru: ≈ 76 000 kristal."],
  ["Demir","Demir, müon odalarını taşıyan dönüş boyunduruğundadır."]]},
 {q:"iSpy'da müon odalarına kadar uzanan uzun kırmızı iz neyi gösterir?", a:1, o:[
  ["Elektron","Elektron izi yeşildir ve ECAL'de biter."],
  ["Müon","Doğru: uzun kırmızı iz müondur."],
  ["Kayıp enerji","Kayıp enerji mor/macenta bir okla gösterilir."],
  ["Foton","Fotonun izi yoktur."]]},
 {q:"Yüksüz bir hadronun (ör. nötron) imzası nedir?", a:0, o:[
  ["İz yok; enerjisinin büyük kısmı HCAL'de","Doğru: yüksüz olduğu için iz bırakmaz, hadron olduğu için HCAL'de durur."],
  ["İz var; enerji ECAL'de","Bu bir elektronun imzasıdır."],
  ["İz yok; enerji ECAL'de","Bu bir fotonun imzasıdır."],
  ["Hiçbir sinyal yok","Bu bir nötrinonun durumudur."]]}
],
m6: [
 {q:"Enine momentum (p<sub>T</sub>) nedir?", a:2, o:[
  ["Momentumun demet ekseni boyunca bileşeni","Bu boylamsal bileşendir."],
  ["Parçacığın toplam enerjisi","Enerji ve momentum farklı niceliklerdir."],
  ["Momentumun demet eksenine dik bileşeni","Doğru: verilen alan ve yük için enine görünümdeki yarıçap bu bileşeni verir."],
  ["İzin yarıçapı","Yarıçap p<sub>T</sub>'den hesaplanır ama p<sub>T</sub>'nin kendisi değildir."]]},
 {q:"B = 3,8 T'de p<sub>T</sub> = 10 GeV olan birim yüklü bir izin yarıçapı yaklaşık kaçtır?", a:1, o:[
  ["≈ 0,88 m","Bu 1 GeV'lik izin yarıçapıdır."],
  ["≈ 8,8 m","Doğru: r = 10 / (0,3 · 3,8) ≈ 8,8 m."],
  ["≈ 88 m","Bu ≈ 100 GeV'lik bir ize karşılık gelir."],
  ["≈ 1,1 m","Bu iz sürücünün dış yarıçapıdır."]]},
 {q:"iSpy Y-X görünümünde saat yönünde kıvrılan iz hangi yüke sahiptir?", a:0, o:[
  ["Pozitif","Doğru: QuarkNet kuralına göre pozitif iz saat yönünde kıvrılır."],
  ["Negatif","Negatif iz saat yönünün tersine kıvrılır."],
  ["Yüksüz","Yüksüz parçacıklar iz bırakmaz, kıvrılmaz."],
  ["Kıvrım yükü söylemez","Kıvrılma yönü yükün işaretini verir."]]},
 {q:"Enine momentumu 40 GeV/c olan bir müon izi iz sürücüde neden neredeyse düz görünür?", a:3, o:[
  ["Çünkü müonlar manyetik alandan etkilenmez","Müonlar yüklüdür ve alandan etkilenir."],
  ["Çünkü iz sürücüde manyetik alan yoktur","İz sürücü 3,8 T'lik solenoidin içindedir."],
  ["Çünkü yüksek enerjili izler kıvrılmaz","Kıvrılırlar, ama çok az."],
  ["Çünkü yarıçap ≈ 35 m, iz sürücü ise ≈ 1,1 m","Doğru: sagitta yalnızca ≈ 4 mm olur."]]},
 {q:"Bir W adayında leptonun kıvrılma yönünü seçemiyorsanız ne yaparsınız?", a:2, o:[
  ["W⁺ seçerim, çünkü daha sık","Bu, W⁺:W⁻ oranını yapay olarak büyütür."],
  ["Olayı silerim","Olayı silmek gerekmez; yük bilinmese de W adayıdır."],
  ["W± (yük belirlenemedi) seçerim","Doğru: bu seçenek tam bu durum içindir."],
  ["Z seçerim","Tek leptonlu ve MET'li bir olay Z adayı değildir."]]}
],
m7: [
 {q:"Kayıp enine momentum vektörü nasıl tanımlanır?", a:1, o:[
  ["Kalorimetrelerde ölçülen toplam enerji","Bu görünen enerjidir, kayıp değil."],
  ["Görünen bütün parçacıkların enine momentumlarının vektör toplamının tersi","Doğru: denge için eksik kalan vektör; büyüklüğü MET'tir."],
  ["Nötrinonun doğrudan ölçülen enerjisi","CMS nötrinoyu algılamaz; olası varlığı momentum dengesizliğinden çıkarılır."],
  ["Demetlerin enerji kaybı","MET tek bir olaydaki momentum dengesizliğidir."]]},
 {q:"Momentum dengesi neden yalnızca enine düzlemde kurulur?", a:3, o:[
  ["Çünkü enine düzlemde manyetik alan yoktur","Alanın denge hesabıyla ilgisi yoktur."],
  ["Çünkü dedektör boylamsal momentum ölçemez","İzlerin boylamsal momentumu da ölçülür; sorun başlangıç değeridir."],
  ["Çünkü boylamsal momentum korunmaz","Momentum her doğrultuda korunur."],
  ["Çünkü çarpışan kuark ve gluonların başlangıçtaki boylamsal momentumu bilinmez","Doğru: başlangıçta yalnızca enine toplamın ≈ 0 olduğunu biliriz."]]},
 {q:"Bir olayda tek bir uzun kırmızı iz ve 35 GeV MET var. Bu ne adayıdır?", a:0, o:[
  ["W → μν","Doğru: bir müon ve büyük MET."],
  ["Z → μμ","Z için iki müon gerekir."],
  ["W → eν","Elektron izi yeşildir ve ECAL'de biter."],
  ["H → γγ","Fotonların izi yoktur."]]},
 {q:"Zıt yüklü iki elektronun değişmez kütlesi 91 GeV. Olayda 5 GeV MET var. Hangi ana parçacık iyi bir adaydır?", a:2, o:[
  ["W → eν","W'de tek bir görünen lepton ve genellikle büyük MET olur."],
  ["Nötrino çifti","Nötrinolar görünmez; burada iki görünen lepton var."],
  ["Z → ee","Doğru: kütlesi 91 GeV civarında olan zıt yüklü bir ee çifti ve küçük MET iyi bir Z adayıdır."],
  ["W → μν","Burada müon yok."]]}
],
m8: [
 {q:"İki parçacığın değişmez kütlesi hangi formülle hesaplanır (c = 1)?", a:1, o:[
  ["M = E₁ + E₂","Bu yalnızca toplam momentum sıfırsa doğrudur."],
  ["M² = (E₁ + E₂)² − |p₁ + p₂|²","Doğru: genel tanım budur."],
  ["M = p<sub>T1</sub> + p<sub>T2</sub>","Enine momentumların toplamı kütle değildir."],
  ["M² = E₁² + E₂²","Momentum terimleri eksik; bu bir kütle vermez."]]},
 {q:"Değişmez kütle neden her gözlem çerçevesinde aynı çıkar?", a:3, o:[
  ["Çünkü enerji her çerçevede aynıdır","Enerji çerçeveden çerçeveye değişir."],
  ["Çünkü momentum her çerçevede sıfırdır","Momentum yalnızca ana parçacığın durgun çerçevesinde sıfırdır."],
  ["Çünkü dedektör hareket etmez","Bu, değişmezliğin nedeni değildir; teorik bir özelliktir."],
  ["Çünkü E² − |p|² birleşimi özel göreliliğe göre bütün gözlemciler için aynıdır","Doğru: tıpkı döndürülen bir çubuğun boyunun değişmemesi gibi."]]},
 {q:"İki müon için M² ≈ 8343 GeV² bulundu. Kütle yaklaşık kaçtır ve ne adayıdır?", a:0, o:[
  ["≈ 91 GeV, Z adayı","Doğru: √8343 ≈ 91,3 GeV; Z'nin kütlesi 91,19 GeV."],
  ["≈ 125 GeV, Higgs adayı","√8343 ≈ 91; ayrıca Higgs iki müona çok nadir bozunur."],
  ["≈ 80 GeV, W adayı","W iki müona bozunamaz; yük korunmaz."],
  ["≈ 3 GeV, J/ψ adayı","Bu √9 olurdu; 8343'ün karekökü çok daha büyüktür."]]},
 {q:"M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh(Δη) − cos(Δφ)] yaklaşık formülü ne zaman geçerlidir?", a:2, o:[
  ["Leptonlar yavaşken","Yavaş leptonlarda kütle ihmal edilemez."],
  ["Yalnızca elektronlar için","Müonlar için de geçerlidir, yeter ki E ≫ m olsun."],
  ["Leptonların kütlesi enerjilerinin yanında ihmal edilebilecek kadar küçükse (E ≫ m)","Doğru: Z bozunumundaki birbirinden ayrık ve enerjik leptonlar için iyi çalışır."],
  ["Her durumda tam olarak","Kütleler ihmal edildiği için yaklaşıktır."]]},
 {q:"CIMA'da W adayları için neden kütle girilmez?", a:1, o:[
  ["Çünkü W'nin kütlesi yoktur","W'nin kütlesi 80,37 GeV'dir."],
  ["Çünkü nötrinonun boylamsal momentumu bilinmez","Doğru: değişmez kütle formülü için gereken bilgi eksiktir."],
  ["Çünkü W yalnızca kuarklara bozunur","Masterclass'ta W'nin lepton bozunumlarını kullanırız."],
  ["Çünkü W hızlı hareket eder","Değişmez kütle hareketten etkilenmez."]]}
],
m9: [
 {q:"Masterclass'ta bir Z bozonu iSpy'da nasıl görünür?", a:3, o:[
  ["Bir lepton ve büyük MET","Bu bir W adayının görünüşüdür."],
  ["Yalnızca büyük MET","Görünen lepton olmadan sınıflandırma yapılamaz."],
  ["Dört foton","Bu masterclass kategorilerinden biri değildir."],
  ["İki zıt yüklü lepton, az ya da hiç MET","Doğru: Z → ee ya da Z → μμ."]]},
 {q:"J/ψ mezonu neden oluşur ve kütlesi kaçtır?", a:0, o:[
  ["c <span class='bar'>c</span>, 3,097 GeV","Doğru: tılsım kuarkı ve karşıtı."],
  ["b <span class='bar'>b</span>, 9,460 GeV","Bu Υ(1S)'dir."],
  ["u <span class='bar'>d</span>, 80,37 GeV","Bu bir W⁺'nın üretildiği kuark çiftidir; J/ψ değil."],
  ["e⁺e⁻, 91,19 GeV","Bu bir Z bozunumunun ürünüdür."]]},
 {q:"Rezonans, kütle histogramında nasıl görünür?", a:2, o:[
  ["Histogramın tamamen boş olması","Boşluk değil, birikim beklenir."],
  ["Düzgün azalan bir eğri","Bu, arka plan olayların tipik görünüşüdür."],
  ["Parçacığın kütlesi civarında bir tepe","Doğru: tepenin bir genişliği vardır (Z için ≈ 2,50 GeV doğal genişlik; dedektör çözünürlüğü onu daha da genişletir)."],
  ["Tek bir çok ince çizgi","Kısa ömürlü parçacıklar sıfırdan büyük genişlikte tepe verir."]]},
 {q:"İki dönüşmemiş fotonlu bir H → γγ olayı iSpy'da nasıl görünür?", a:1, o:[
  ["İki uzun kırmızı iz","Bu iki müon olurdu."],
  ["İz sürücüde iz bırakmayan iki ECAL birikimi","Doğru: fotonlar yüksüzdür, ECAL'de durur."],
  ["İki yeşil iz ve büyük MET","Dönüşmemiş fotonun izi yoktur; MET de beklenmez."],
  ["Dört lepton","Bu H → ZZ* kanalıdır."]]},
 {q:"W bozonunun e ve μ kanallarına yaklaşık eşit oranda bozunmasının nedeni nedir?", a:3, o:[
  ["Elektron ve müonun kütleleri eşittir","Müon elektrondan ≈ 207 kat ağırdır."],
  ["Dedektör ikisini aynı verimle algılar","Algılama verimi farklı olabilir; bu, oranın nedeni değildir."],
  ["W yalnızca leptonlara bozunur","W en çok kuark çiftlerine bozunur."],
  ["Lepton evrenselliği: zayıf etkileşim e ve μ'ye aynı güçle etki eder","Doğru: bu yüzden e:μ ≈ 1 bekleriz."]]}
],
m10: [
 {q:"Bir olayda bir e⁺e⁻ çifti ve bir μ⁺μ⁻ çifti var. Kategorisi nedir?", a:0, o:[
  ["2e2μ","Doğru: 4-lepton histogramına giden NP adayı."],
  ["ee","Müon çifti de sayılmalıdır."],
  ["μν","Burada dört lepton var, MET'li tek müon değil."],
  ["zoo","Bu olay kurallara uyuyor."]]},
 {q:"Bir elektron ve bir müon bulunan belirsiz bir olayda ne yapılır?", a:2, o:[
  ["İkisini de atarım","Bir lepton tutulmalıdır."],
  ["Enine momentumu yüksek olan leptonu atarım","Kural tersidir."],
  ["Enine momentumu düşük olan leptonu atarım","Doğru: QuarkNet belirsizlik kuralı."],
  ["Olayı 2e2μ yaparım","2e2μ için iki elektron ve iki müon gerekir."]]},
 {q:"ECAL'de enerji bırakmayan bir “elektron” izi ile ne yapılır?", a:1, o:[
  ["Müon sayılır","Müon izi müon odalarına ulaşır; renk ve uzunluk da farklıdır."],
  ["Atılır","Doğru: gerçek elektron ECAL'de enerji bırakır."],
  ["İki elektron sayılır","Bir iz iki parçacık olamaz."],
  ["Foton sayılır","Fotonun izi yoktur; burada bir iz var."]]},
 {q:"Yük kuralını kullanabilmek için iSpy'da hangi görünüm seçilir?", a:3, o:[
  ["Perspektif, yan görünüm","Yan görünümde enine kıvrım görülmez."],
  ["Herhangi bir görünüm","Kural görünümün yönüne bağlıdır."],
  ["Z-Y görünümü","Bu, demet eksenini içeren bir görünümdür."],
  ["Orthographic, Y-X görünümü","Doğru: enine görünüm; kural bu görünüme göre tanımlıdır."]]},
 {q:"Aşağıdaki kategorilerden hangisinde kütle girilir?", a:0, o:[
  ["μμ","Doğru: iki müon bir nötr parçacık (NP) adayıdır."],
  ["μν","W adaylarında kütle girilmez."],
  ["eν","W adaylarında kütle girilmez."],
  ["zoo","Sınıflanamayan olayda kütle girilmez."]]}
],
m11: [
 {q:"Temeldeki W → eν ve W → μν bozunma olasılıkları neden neredeyse eşittir?", a:1, o:[
  ["Çünkü elektron ve müonun kütlesi aynıdır","Kütleleri çok farklıdır."],
  ["Çünkü W elektron ve müona aynı güçle bağlanır (lepton evrenselliği)","Doğru: bu yüzden e:μ ≈ 1 bekleriz."],
  ["Çünkü veri dosyaları öyle hazırlanmıştır","Alıştırma üreteci bu fiziksel beklentiyi yansıtır; onun nedeni değildir."],
  ["Çünkü müonlar elektronlara dönüşür","Bir müon bir elektrona ve iki nötrinoya bozunabilir. Bu sonraki bozunma W'nin dallanma oranlarını açıklamaz."]]},
 {q:"W⁺:W⁻ oranı neden 1'den büyüktür?", a:2, o:[
  ["Çünkü pozitif parçacıklar daha kararlıdır","Kararlılıkla ilgisi yoktur."],
  ["Çünkü dedektör pozitif yükleri daha iyi görür","Oran, üretim fiziğinden gelir."],
  ["Çünkü proton iki u, bir d değerlik kuarkı taşır; W⁺ u <span class='bar'>d</span>'dan oluşur","Doğru: u kuarkı daha bol olduğu için W⁺ daha sık oluşur."],
  ["Çünkü W⁻ hiç oluşmaz","W⁻ de oluşur, sadece daha seyrek."]]},
 {q:"Rastgele ortaya çıkan bir türden 100 olay saydınız (ör. W<sup>+</sup> adayları). Bu sayımın istatistiksel belirsizliği yaklaşık ne kadardır?", a:0, o:[
  ["≈ 10 olay (%10)","Doğru: √100 = 10 olay, yani %10."],
  ["≈ 1 olay (%1)","10 000 olay için √N = 100 olaydır, bu da %1 eder."],
  ["≈ 50 olay (%50)","Bu çok büyük; √N kuralı daha küçük verir."],
  ["Belirsizlik yoktur","Rastgele süreçlerde her sayımın bir belirsizliği vardır."]]},
 {q:"4-lepton histogramında 125 GeV civarında iki aday gördünüz. Doğru yorum hangisi?", a:3, o:[
  ["Higgs bozonunu kanıtladık","İki olay bir keşif için yetmez."],
  ["Higgs bozonu yoktur","Az olay, yokluğu da kanıtlamaz."],
  ["Bu olaylar kesinlikle hatalıdır","Olaylar ilginç adaylardır."],
  ["İlginç adaylar, ama bu veride sonuç çıkaracak kadar olay yok","Doğru: dürüst yorum budur."]]},
 {q:"“Başka yere bak” etkisi ne anlatır?", a:1, o:[
  ["Histogram yalnızca bir kütle aralığında incelenmelidir","Etki tersine, çok yere bakmanın sonucunu anlatır."],
  ["Çok kutulu bir histogramda bir yerde rastgele bir tümsek görmek olağandır","Doğru: bu yüzden tek bir tümseğe hemen anlam yüklenmez."],
  ["Başka okulların verisine bakmak yasaktır","Tersine, veriler birleştirilir."],
  ["Tepeler her zaman yanlış yerde çıkar","Beklenen tepeler beklenen yerde çıkar."]]}
],
teacher: [
 {q:"Bir öğrenci “Bu olay Z mi?” diye soruyor. En uygun tepki hangisi?", a:2, o:[
  ["“Evet, Z.” demek","Hazır cevap, öğrencinin kuralı uygulamasını engeller."],
  ["Olayı atlamasını söylemek","Atlamak yerine kural uygulanmalıdır."],
  ["“Kaç lepton görüyorsun, hangi renk, MET var mı?” diye sormak","Doğru: soru ile yönlendirmek, kuralı öğrenciye uygulatır."],
  ["Hile kâğıdını toplamak","Hile kâğıdı tam bu iş için masadadır."]]},
 {q:"Grubunuza atanmış bir yedek tablo var. CIMA kullanılamazsa ne yapmalısınız?", a:0, o:[
  ["Önceden kararlaştırılmış, size atanan yedek tabloya geçmek","Doğru: düzenleyiciyle önceden kararlaştırılan bir yedek, sonuçların kaydedilmesini sağlar."],
  ["Analizi iptal etmek","Yedek yol varken buna gerek yoktur."],
  ["Sonuçları yalnızca sözlü paylaşmak","Birleşik histogramlar için kayıtlı sonuç gerekir."],
  ["iSpy'ı kapatıp yeniden açmak","Sorun iSpy'da değil, sonuç toplama aracındadır."]]},
 {q:"Bir grup yükü belirleyemediği W adaylarını W⁺ olarak işaretliyor. Sonuç ne olur?", a:1, o:[
  ["Hiçbir etkisi olmaz","Oran sistematik olarak etkilenir."],
  ["W⁺:W⁻ oranı yapay olarak büyür","Doğru: bu yüzden W± seçeneği kullanılmalıdır."],
  ["e:μ oranı bozulur","Yük seçimi lepton çeşidini değiştirmez."],
  ["Kütle histogramı kayar","W adayları kütle histogramına girmez."]]},
 {q:"iSpy'da Y-X görünümünü kullanmanın nedeni nedir?", a:3, o:[
  ["Daha renkli olması","Renkler görünümden bağımsızdır."],
  ["Kütle hesabının yalnızca orada çalışması","Kütle hesabı izleri seçerek yapılır."],
  ["MET'in yalnızca orada görünmesi","Asıl neden yük kuralıdır."],
  ["Yük kuralının (pozitif saat yönünde) bu görünüme göre tanımlanması","Doğru: başka yönden bakınca kıvrım yönü ters görünür."]]}
],
final: [
 {q:"Kuark ve elektronun boyutu hakkında ne biliyoruz?", a:2, o:[
  ["≈ 10⁻¹⁵ m, proton kadar","Bu protonun boyutudur; kuarklar protonun içindedir."],
  ["≈ 10⁻¹⁰ m, atom kadar","Bu atomun boyutudur."],
  ["İç yapı görülmedi; boyutları 10⁻¹⁸ m'den küçük","Doğru: bu, ölçülebilen bir üst sınırdır."],
  ["Tam olarak sıfır olduğu kanıtlandı","Deney yalnızca üst sınır verebilir."]]},
 {q:"Gluon hangi etkileşimi taşır?", a:0, o:[
  ["Güçlü","Doğru: kuarkları hadronlarda bir arada tutar."],
  ["Zayıf","Zayıf etkileşimi W ve Z taşır."],
  ["Elektromanyetik","Elektromanyetik etkileşimi foton taşır."],
  ["Kütleçekim","Kütleçekim SM'de yoktur."]]},
 {q:"Protonun kütle enerjisi yaklaşık ne kadardır?", a:3, o:[
  ["0,511 MeV","Bu elektronun kütle enerjisidir."],
  ["91,19 GeV","Bu Z bozonunun kütlesidir."],
  ["6,8 TeV","Bu, LHC'de Run 3'te bir protonun toplam enerjisidir."],
  ["≈ 0,938 GeV","Doğru."]]},
 {q:"Deneysel parçacık fiziğinde Monte Carlo simülasyonu neden kullanılır?", a:1, o:[
  ["Gerçek verinin yerine geçmesi için","Simülasyon veriyle karşılaştırılır, onun yerine geçmez."],
  ["Ne beklediğimizi ve dedektörün nasıl sinyal vereceğini bilmek için","Doğru: ne beklediğimizi bilmeden ne bulduğumuzu anlayamayız."],
  ["Dedektörü soğutmak için","Simülasyon bir hesaplama yöntemidir."],
  ["Parçacıkları hızlandırmak için","Hızlandırma LHC'nin işidir."]]},
 {q:"CMS solenoidinin manyetik alanı ne kadardır?", a:2, o:[
  ["0,38 T","On kat küçük."],
  ["38 T","On kat büyük."],
  ["3,8 T","Doğru."],
  ["1,1 T","1,1 m iz sürücünün dış yarıçapıdır; alan değil."]]},
 {q:"p<sub>T</sub> = 1 GeV olan birim yüklü bir iz CMS'te hangi yarıçapla kıvrılır?", a:0, o:[
  ["≈ 0,88 m","Doğru: r = 1 / (0,3 · 3,8) ≈ 0,88 m."],
  ["≈ 8,8 m","Bu 10 GeV'lik izin yarıçapıdır."],
  ["≈ 3,8 m","Yarıçap B ile değil, 1/B ile orantılıdır."],
  ["Kıvrılmaz","p<sub>T</sub>'si sıfırdan farklı yüklü bir parçacık 3,8 T'lik alanda enine düzlemde her zaman kıvrılır."]]},
 {q:"QuarkNet hile kâğıdına göre Z olaylarında MET genellikle nasıldır?", a:3, o:[
  ["50 GeV'in üzerinde","Büyük MET daha çok W olaylarının özelliğidir."],
  ["Tam olarak 20 GeV","20 GeV bir yol göstericidir, sabit bir değer değildir."],
  ["Her zaman sıfır","Ölçüm hataları küçük bir MET oluşturabilir."],
  ["20 GeV'den küçük ya da hiç yok","Doğru."]]},
 {q:"Sırt sırta (Δφ = π) ve aynı η'lı iki lepton, her biri p<sub>T</sub> = 45 GeV. Değişmez kütle kaçtır? (M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh Δη − cos Δφ])", a:1, o:[
  ["45 GeV","Kütle tek bir leptonun p<sub>T</sub>'si değildir."],
  ["90 GeV","Doğru: M² = 2·45·45·(1 − (−1)) = 8100, M = 90 GeV."],
  ["0 GeV","Bu, aynı yönde giden iki lepton için olurdu."],
  ["180 GeV","Karekök almayı unutmayın: √8100 = 90."]]},
 {q:"Υ(1S) mezonu hakkında hangisi doğrudur?", a:2, o:[
  ["c <span class='bar'>c</span>, 3,097 GeV","Bu J/ψ'dir."],
  ["u <span class='bar'>d</span>, 80,37 GeV","Bu W⁺ üretimiyle ilgilidir."],
  ["b <span class='bar'>b</span>, 9,460 GeV","Doğru."],
  ["Bir lepton çifti, 91,19 GeV","Bu bir Z bozunumudur."]]},
 {q:"Bir olayda her iki yük işaretini de içeren üç müon var. Kural nedir?", a:0, o:[
  ["Zıt yüklü bir çift seçilir","Doğru: nötr ana parçacık zıt yüklü çift verir."],
  ["Üçü de sayılır, 3μ girilir","Böyle bir kategori yoktur."],
  ["Olay hemen zoo yapılır","Önce belirsizlik kuralı uygulanır."],
  ["En düşük p<sub>T</sub>'li iki müon seçilir","Seçim ölçütü yüktür."]]},
 {q:"W⁺:W⁻ için QuarkNet referans değeri yaklaşık kaçtır?", a:3, o:[
  ["1,0","Bu e:μ için beklenen değerdir."],
  ["2,0","Deniz kuarkları ve momentum dağılımları yüzünden tam 2 olmaz."],
  ["0,7","W⁺ daha sık oluşur; oran 1'den büyüktür."],
  ["≈ 1,4","Doğru."]]},
 {q:"42 W⁺ ve 30 W⁻ saydınız. Hangisi doğru bir yorumdur?", a:1, o:[
  ["Oran 1,4; belirsizliği yoktur","Her sayımın √N mertebesinde belirsizliği vardır."],
  ["Oran ≈ 1,4 ± 0,3; daha kesin sonuç için veriler birleştirilmelidir","Doğru: √(1/42 + 1/30) ≈ 0,24 bağıl belirsizlik."],
  ["Oran 2 olmalıydı; sayım hatalı","Beklenen değer ≈ 1,4'tür."],
  ["Oran 1'den büyük olduğu için W⁻ yoktur","W⁻ de sayıldı (30 tane)."]]}
]
};
