---
name: kashshaf
description: Klasik Arapça metinlerde (7.199 eser, 1930 öncesi) kelime düzeyinde morfolojik arama, sayfa okuma ve kaynak künyesi çıkarma. Hadis, tefsir, fıkıh, kelâm, tarih ve tabakat metinlerinde "nerede geçiyor", "hangi eserde nasıl söylenmiş", "bu rivayet hangi kaynaklarda" soruları için kullan. Arapça kelime, kök (ع.ز.ل), yakınlık ve joker araması destekler.
---

# Kashshaf ile metin araştırması

Araçlar: `kashshaf_catalog`, `kashshaf_search`, `kashshaf_search_combined`,
`kashshaf_proximity`, `kashshaf_wildcard`, `kashshaf_page`, `kashshaf_page_tokens`,
`kashshaf_toc`, `kashshaf_book`, `kashshaf_stats`.

## Sıra

1. **Kitabı bul.** `kashshaf_catalog` ile başlık/müellif/tür ara, `kitap_id` al.
   Aynı isimde birden çok müellif olabilir (Taberî el-Kebîr/es-Sağîr/el-Fakîh);
   `kashshaf_book` ile vefat yılını doğrula.
2. **Modu seç.**
   - Tam ad → `surface`
   - Çekimli kelime → `lemma`
   - Türevler → `root` (noktalı biçim: `ع.ز.ل`)
   - İki kelime arası → `proximity` (mesafe 2 = araya bir kelime girer: أحمد بن حنبل)
   - Yazım belirsiz → `wildcard`
3. **Daralt.** `book_ids` filtresi olmadan korpüs geneli arar; kitap içi arama için
   mutlaka `book_ids` ver.
4. **Oku.** `kashshaf_page` ile sayfayı aç. Kelime düzeyinde şüphe varsa
   `kashshaf_page_tokens`.
5. **Atıf.** `(Kitap, c. X, s. Y; kitap_id=Z)` biçiminde ver. Uydurma yok:
   görmediğin sayfayı atıf gösterme.

## Değişmez kurallar

- **Sayı kanıt değildir.** `الاعتزال` bir kitapta 1 kez geçer ama başka anlamda
  olabilir. Alıntı yapmadan sayfayı aç.
- **Sıralama yok.** API `score: 0.0` döndürür; "ilk 5 sonuç" alaka sırası değildir.
- **Yokluk kanıt değildir.** Bir kelimenin çıkmaması, metinde olmadığını göstermez;
  imlâ, edat, OCR varyantı olabilir. Kök ve lemma ile tekrar dene.
- **Korpüs 1930'da biter.** Sonrası için başka kaynak söyle.
- **Kaynağı ayır.** "Taberî şöyle diyor" ile "Taberî, falanın sözünü naklediyor"
  aynı şey değil. Rivayet edilen görüşü rivayet edene nispet et.
