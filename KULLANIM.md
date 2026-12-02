# Kashshaf ile araştırma — kullanım kılavuzu

Bu dosya ajan için değil, **insan** için: hangi durumda hangi aramayı yapacaksın.

## 1. Hangi mod?

| Elinde olan | Mod | Örnek |
|---|---|---|
| Tam ad, yazımı biliyorsun | `surface` | `"أحمد بن حنبل"` |
| Kelime çekimli/edatlı geçiyor | `lemma` | `"صلاة"` → صلوات, صلاته… |
| Kökten türevleri istiyorsun | `root` | `"ع.ز.ل"` → اعتزل, معتزلة, انعزل… |
| İki kelime arası mesafe | `proximity` | `أحمد ~2 حنبل` (sıralı) |
| Yazımı kestiremiyorsun | `wildcard` | `أب*`, `*رف` |
| İki koşul birden | `combined` | `صلاة & زكاة` |

## 2. Akış

1. **Kitabı kimliklendir** — `kashshaf_catalog`. Aynı isimde çok müellif olur
   (Taberî el-Kebîr / es-Sağîr / el-Fakîh). Yanlış id'ye arama yapma.
2. **Dar başla** — tam ad, `surface`. Sonra `lemma`, sonra `proximity`.
3. **Sayıyı yorumlama, sayfayı aç** — kelime eşleşmesi kavram eşleşmesi değildir.
   Örnek: `الاعتزال` Bedâiu's-sanâi'de 1 yerde geçer ama orada Mu'tezile değil,
   "şüpheden uzak olma" anlamındadır.
4. **Atfı yazarken** cilt/sayfa ver: `(el-Kâmil, c. 6, s. 678; kitap_id=3379)`.
5. **Şüphedeysen ikinci kaynakla karşılaştır** — aynı rivayet farklı kitaplarda
   farklı gerekçeyle geçebilir.

## 3. Ölçülmüş örnekler

| Sorgu | Sonuç | Süre |
|---|---|---|
| `صلاة` (lemma, tüm korpüs) | 785.100 | 74 ms |
| `صلاة & زكاة` (combined) | 46.272 | 21 ms |
| `صلاة ~3 زكاة` (proximity) | 20.000 | 78 ms |
| `حنبل` (lemma, Taberî'nin Târîḫ'i) | 13 | 10 ms |
| `أحمد بن حنبل` (surface, aynı kitap) | 4 | 9 ms |
| `ع.ز.ل` (root, Bedâiu's-sanâi') | 82 | 11 ms |

Not: aynı kitapta tam ad 4, kök 82. Fark, morfolojik recall.

## 4. Tuzaklar

- **Sıralama yok.** İlk sonuç "en iyi" değil. Filtrele, sayfala, oku.
- **Yanlış etiketlenmiş dosya olabilir.** Korpüs derlemesinde en az bir kitap
  başlığıyla uyuşmuyor; künyeyi `kashshaf_book` ile doğrula.
- **İmlâ normalizasyonu var.** `احمد` ile `أحمد` aynı sonucu verir; boşuna varyant denemeyin.
- **Harekesiz/harekeli fark etmez** ama kelime sınırları edatları ayırır:
  `وحنبل` ayrı bir yüzey biçimidir (lemma araması yakalar, yüzey yakalamaz).
- **Korpüs 1930'da keser.** Modern çalışmalar için Şamile veya başka kaynak gerekir.
