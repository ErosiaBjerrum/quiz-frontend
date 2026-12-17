
# JSON-format til spørgsmålsimport

Gem filen som UTF-8 med filtypen `.json`. Filen har én JSON-liste på øverste niveau og rummer højst **500 spørgsmål og 8 MiB**. Hver række følger denne struktur.

```json
[
  {
    "category": "Geografi",
    "difficulty": "HARD",
    "question": "Hvilken europæisk hovedstad ligger ved floden Tejo?",
    "correctAnswer": "Lissabon",
    "incorrectAnswers": ["Madrid", "Rom", "Wien"],
    "image": null
  },
  {
    "category": "Natur",
    "difficulty": "EASY",
    "question": "Hvilket dyr lægger æg?",
    "correctAnswer": "En høne",
    "incorrectAnswers": ["En ko", "En hund", "En kat"]
  }
]
```

| Felt | Regel |
| --- | --- |
| `category` | Kategorinavn, gerne fra den eksisterende bank. Ukendte kategorier markeres i forhåndsvisningen. Vælg en eksisterende kategori i rækkeeditoren, eller brug **Opret kategorien »…«** i importvisningen. Appen kontrollerer alle rækker igen og bevarer rettelser og fravalg. |
| `difficulty` | Én af `VERY_EASY`, `EASY`, `MEDIUM`, `HARD` og `VERY_HARD`. |
| `question` | Spørgsmål på dansk med 1–255 tegn. |
| `correctAnswer` | Ét korrekt svar med 1–255 tegn. |
| `incorrectAnswers` | Præcis tre forkerte svar, hvert med 1–255 tegn. Alle fire svar skal være forskellige. |
| `image` | Udeladt eller `null` for spørgsmål uden billede. Brug `data:image/png;base64,…` eller `data:image/jpeg;base64,…` til indbyggede billeder. Grænsen på **8 MiB for hele JSON-filen** omfatter Base64. Tilføj større billeder på op til **15 MiB før optimering** ved at slippe dem i rækkeeditoren eller vælge dem via filvælgeren. Hvis importen stadig overstiger 8 MiB efter optimering, fordeles den over flere filer. |

Ved tekstlig dubletkontrol ignoreres versaler og overflødige mellemrum. Et spørgsmål sammenlignes med de aktuelle versioner i banken, inklusive inaktive spørgsmål. Hvis to gyldige rækker i filen har samme spørgsmålstekst, er kun den første gyldige række valgbar. Ret teksten eller behold én række. Serveren kontrollerer også, at de fire svarmuligheder er forskellige efter normalisering.

Slip JSON-filen i uploadområdet under **Importér spørgsmål**, eller vælg den via filvælgeren. Gyldige rækker vælges ved upload. Brug statusfilter, rækkeeditor og afkrydsning til at gennemgå dem. **Importér valgte** sender kun de markerede rækker. Hvis en valgt række siden er blevet en dublet eller ikke længere er gyldig, afvises hele den valgte import. Kontrollér filen igen før næste forsøg.

Brug JSON-teksten alene ved generering med en AI-model. Bed om dansk indhold, eksisterende kategorinavne, de præcise enum-værdier, ét entydigt facit og tre plausible forkerte svar. Faktatjek og sproglig kvalitetssikring før import foregår redaktionelt.
