# Receipt fonts

The PDF payment receipt (`src/lib/payments/receipt-pdf.ts`) draws its text with these fonts,
one per writing system. A receipt embeds only the letters it uses.

| Files | Font | Used for |
| --- | --- | --- |
| NotoSans-* | Noto Sans | Latin, Cyrillic, punctuation |
| Yaldevi-* | Yaldevi | Sinhala |
| NotoSansTamil-* | Noto Sans Tamil | Tamil |
| NotoSansDevanagari-* | Noto Sans Devanagari | Hindi |
| NotoSansArabic-* | Noto Sans Arabic | Arabic |
| NotoSansSC-* | Noto Sans SC | Chinese |
| NotoSansJP-* | Noto Sans JP | Japanese |

The files are modified versions of the originals from Google Fonts:

- Noto Sans is cut down to Latin, Cyrillic and punctuation.
- Noto Sans SC keeps the GB2312 characters, Noto Sans JP the JIS X 0208 characters, plus every
  character in the Chinese and Japanese site dictionaries. A rare character outside these sets
  (in a guest's name, say) falls back to another font or does not show.
- All files are saved with their glyph data padded to 4 bytes: fontkit's subsetter breaks
  on unpadded data.

All the fonts are licensed under the SIL Open Font License 1.1 (see OFL.txt).
