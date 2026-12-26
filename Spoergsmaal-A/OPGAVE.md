# BornQuiz – spørgsmålsskærm A

Implementér den godkendte spørgsmålsskærm i den eksisterende React-frontend. Læs først projektets instruktioner og PROJECT.md. Undersøg den aktuelle spørgsmålskomponent, dens animationer og betingelser for visning af svar i singleplayer og multiplayer. Bevar brugerens lokale ændringer.

## Visuel reference

Åbn reference/index.html. Brug reference/reference.css som visuelt udgangspunkt. Referencen viser layout og farver. Projektets eksisterende kode er facit for funktionalitet, animationer og timing. Referencens fem spørgsmål, scoreberegning, knappen Næste, dialog og genstart er kun til demonstration. Overfør ingen demologik eller hardkodede data.

- Brug Arkadehavnens eksisterende temavariabler, Jersey 25, ArcadeIcon og ArcadeButton. Udvid med afgrænsede varianter efter behov. Bevar den godkendte forside og øvrige sider uændret.
- Genbrug eksisterende baggrunde, skrifttype og grafik. Kopiér kun nye nødvendige aktiver fra referencen, fx point.svg og geografi.svg. Vis den aktuelle kategoris ikon og navn. Bevar understøttelse af alle kategorier.
- Øverst vises progression, samlet score og Forlad quiz. Brug det lyse kort med mørk pixelkant, orange kategorifane, sværhedsgrad og spørgsmålets pointværdi. Adskil pointværdien fra den samlede score.
- Vis de eksisterende svarmuligheder som lyse arkadeknapper i én kolonne på både mobil og desktop. Centrér svarteksten uden bogstaver eller numre. Understøt lange tekster, danske tegn og alle eksisterende svarantal. Bevar tydeligt tastaturfokus og korrekt/forkert-feedback med mere end farve.

## Aftalt animationssekvens

1. Vis kort, kategorifane, ikon og kategorinavn samlet fra første visning af hvert spørgsmål. De skal være statiske og må ikke arve animation fra en fælles forælder. Ingen separat kategoriforsinkelse.
2. Bevar appens eksisterende glidende indgang for sværhedsgrad og pointværdi og derefter spørgsmålstekst. Genbrug de nuværende animationer, varigheder og indbyrdes timing. Reservér plads, så kort og kategori står stille.
3. Bevar svarenes nuværende rækkefølge og timing samt tidspunktet for, hvornår man kan svare. Ændr ikke spillets tidsstyring for at fjerne kategoriens animation. Afspil ikke sekvensen igen ved almindelige genrenderinger, scoreændringer eller modspillersvar. Respektér reduceret bevægelse.

## Afgrænsning og kontrol

Kun præsentation. JSX og CSS må ændres. Bevar spilregler, pointberegning, svarafgivelse, navigation, forlad-bekræftelse, WebSockets, multiplayer og eventuelle tidsgrænser. Ingen backendændringer. Modspillersvar viser fortsat navn uden avatar.

Kør relevante tests, lint og produktionsbuild. Kontrollér i browser ved 320 × 568, 390 × 844, 1440 × 900 og 3840 × 2160. Afprøv korte og lange spørgsmål, lange svar, korrekt og forkert svar, spørgsmåls­skift, reduceret bevægelse og begge spiltyper. Tjek animationsforløbet undervejs. Undgå overlap og afklipning. Tillad lodret rulning efter behov. Kontrollér også forsiden for regressioner. Opdatér PROJECT.md. Rapportér hvad der er ændret, testet og ikke verificeret.

Hold Spoergsmaal-A uden for appens imports og build. Ingen commit, push eller deployment.
