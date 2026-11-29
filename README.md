# CMS Masterclass Akademi / Academy

Uluslararası CERN Masterclass'ına (CMS W/Z/Higgs yolu, QuarkNet WZH ölçümü) katılacak lise öğrencileri ve öğretmenleri için modüler e-öğrenme seti. Türkçe ve İngilizce.

A modular e-learning set for high-school students and teachers taking part in the CERN International Masterclass (CMS W/Z/Higgs path, QuarkNet WZH measurement). Turkish and English.

- Türkçe: https://isildakbora.github.io/cms-masterclass-prep/
- English: https://isildakbora.github.io/cms-masterclass-prep/en/

## İçerik / Contents

13 modül: masterclass günü, maddenin yapısı, Standart Model, LHC, parçacık–madde etkileşimleri, CMS ve parçacık imzaları, manyetik alanda izler, kayıp enine momentum, değişmez kütle, W/Z/Higgs, iSpy benzeri olay laboratuvarı, sonuçları yorumlama, öğretmen rehberi ve final sınavı.

Olay laboratuvarındaki olaylar bilgisayarla üretilmiş alıştırma olaylarıdır; masterclass günü gerçek CMS verisi iSpy-webgl ve CIMA ile analiz edilir.

The event-lab events are computer-generated practice events; on the masterclass day, recorded CMS data are analysed with iSpy-webgl and CIMA.

## Derleme / Build

```bash
python3 make.py .            # build/ + build_en/ + elearn/widgets*.js -> elearn/cms-masterclass-*.html
python3 make_site.py . docs  # -> docs/index.html (TR), docs/en/index.html (EN)
node elearn/check_widgets.mjs      # fizik öz-denetimi / physics self-check
node elearn/check_widgets_en.mjs
node build/_quizcheck.js build/p7_data.js
node --check build/p8_app.js && node --check build_en/p8_app.js   # sözdizimi / syntax
```

Sayfalar tek dosyadır ve çevrimdışı çalışır (yalnızca yazı tipleri Google Fonts'tan yüklenir). / Pages are single files and work offline (only fonts load from Google Fonts).

## Kaynaklar / Sources

- QuarkNet CMS WZH measurement: https://quarknet.org/content/cms-wzh-path-measurement
- QuarkNet CMS Masterclass Documentation: https://quarknet.org/content/cms-masterclass-documentation
- Olay görüntüleri / event images: QuarkNet CMS WZH Masterclass cheat sheet.

Prof. Dr. Bora Işıldak, Yıldız Teknik Üniversitesi
