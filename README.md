# Kashshaf MCP

[al-Kashshāf](https://kashshaf.com) klasik Arapça korpüsü için MCP sunucusu.
Tek dosya, bağımlılık yok, Node 18+ ile çalışır.

**Korpüs:** 7.199 eser, ~991 milyon kelime, 1930'dan önce vefat etmiş müellifler
(Şamile 4.679 + OpenITI/KITAB 2.451 + Nuṣūṣ 69). Her kelime morfolojik olarak
etiketli: yüzey biçim, lemma, kök, tür (POS), özellikler, edatlar.

## Araçlar (10)

| Araç | İş |
|---|---|
| `kashshaf_search` | lemma / kök / yüzey modunda arama |
| `kashshaf_search_combined` | AND / OR boolean |
| `kashshaf_proximity` | N kelime yakınlık, sıralı veya sırasız |
| `kashshaf_wildcard` | `أب*`, `*رف`, `أح*مد` |
| `kashshaf_page` | sayfanın tam metni |
| `kashshaf_page_tokens` | kelime kelime lemma/kök/POS çözümlemesi |
| `kashshaf_toc` | içindekiler |
| `kashshaf_book` | künye |
| `kashshaf_catalog` | katalogda kitap/müellif/tür arama |
| `kashshaf_stats` | korpüs durumu |

## Kurulum

### Claude Code

```sh
claude mcp add kashshaf --scope user -- node /TAM/YOL/server.mjs
```

### Claude Desktop

`claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`,
Windows: `%APPDATA%\Claude\`):

```json
{
  "mcpServers": {
    "kashshaf": { "command": "node", "args": ["/TAM/YOL/server.mjs"] }
  }
}
```

### Cursor

`~/.cursor/mcp.json` — yukarıdakiyle aynı biçim.

### OpenCode

`~/.config/opencode/opencode.json`:

```json
{ "mcp": { "servers": { "kashshaf": { "type": "local", "command": ["node", "/TAM/YOL/server.mjs"] } } } }
```

## Hızlı deneme

```
kashshaf_stats {}
kashshaf_catalog {"query":"بدائع الصنائع"}
kashshaf_search {"q":"صلاة","mode":"lemma","limit":5}
kashshaf_search {"q":"ع.ز.ل","mode":"root","book_ids":"3069"}
kashshaf_proximity {"terms":[{"query":"أحمد"},{"query":"حنبل"}],"distance":2,"ordered":true,"book_ids":[886]}
```

## Sınırlar (dürüstçe)

- **Resmî API değil.** Kashshaf web uygulamasının kendi çağrılarından çıkarıldı;
  haber verilmeden değişebilir. Bozulursa hata metni döner, sessiz boş sonuç vermez.
- **Alaka sırası yok.** API `score: 0.0` döndürür; sonuçlar indeks sırasındadır.
  Bu yüzden `book_ids`, sayfalama ve sayfayı açıp okumak gerekir.
- **Korpüs lisansı:** CC BY-NC-SA 4.0 — araştırma/eğitim serbest, ticari kullanım kısıtlı.
  Atıfta [kashshaf.com](https://kashshaf.com) belirtilmeli.
- **Morfoloji:** CAMeL Tools MSA modeliyle etiketlenmiş; arkaik ve nadir formlarda
  lemma hatası olabilir.
- **Nazik ol.** Rate limit bilinmiyor; toplu çekimde istekleri aralıklı tut.

## Lisans

Kod: MIT. Metinler ve dizin: kashshaf.com'a aittir, yukarıdaki korpüs lisansına tabidir.

## Teşekkür

Korpüs ve API: Antonio Musto — [kashshaf.com](https://kashshaf.com)
([kaynak kod](https://github.com/ammusto/kashshaf)).
