# BornQuiz · Arkadehavnen · første arbejdspakke

Implementér den godkendte forside i det eksisterende React-projekt. Læs først projektets instruktioner og PROJECT.md. Undersøg den nuværende forside, navigation, brugerroller og komponenter. Bevar brugerens lokale ændringer.

## Visuel reference

Åbn reference.html sammen med reference.css. Det er en statisk visning af en administrator. Brug den som visuelt mål. demo-avatar.webp er kun et eksempel. Undlad at kopiere referencefiler, demoavatar eller hele denne mappe ind i projektet.

- Genbrug identiske filer i projektet. Kopiér kun de manglende produktionsfiler fra assets. Undgå dubletter og eksterne fontkald. Medtag OFL.txt sammen med Jersey 25.
- Brug Arkadeguld.svg, Jersey 25, knap A (Arkade) og ikonsæt A (Figur i dobbelt pixeltæthed). Bevar ikonernes pixelgitter og farver. Brug create, join og settings som i referencen. Bevar de eksisterende avatarer og deres ID'er.
- Brug question.svg til det svævende spørgsmålstegn og som foreløbigt favicon. Spørgsmålstegnet er dekorativt. Respektér reduceret bevægelse.
- Brug mobilbaggrunden i stående format og 4K-filen i bredformat. Brug picture med source, så browseren henter den relevante variant. Bevar proportioner og motiv uden at strække billedet. Tilpas beskæringen, så havnen, båden og solen så vidt muligt er synlige, og knapperne ligger over vandet. På brede skærme skal baggrunden fylde hele bredden.
- Bevar knapperne Opret quiz og Deltag i quiz med tydeligt tastaturfokus, hover, tryk og deaktiveret tilstand. Sørg for gode trykflader på mobil.

## Funktion og afgrænsning

Bevar alle eksisterende brugerflows, routes, rettigheder og handlinger. Vis den faktiske bruger og det aktuelle profilbillede. Bevar adgangen til login og registrering for besøgende. Håndtér manglende avatar og lange navne. Administration vises kun for brugere med adgang. Ingen hårdkodede demodata eller prototypevælgere.

Definér genbrugelige temaværdier for farver, typografi, afstande og skygger. Genbrug projektets struktur og lav en fælles knap og ikonløsning. Afgræns den nye stil til forsiden i denne omgang. Ingen visuelle ændringer på andre sider, ingen backendændringer.

## Kontrol

Kør relevante tests, lint og produktionsbuild. Kontrollér visuelt i browser ved 320 × 568, 390 × 844, 1440 × 900 og 3840 × 2160. Sammenlign med referencen. Prøv gæst, bruger med og uden avatar samt administrator. Tjek tastatur, navigation, klik og eventuelle overlap. Ret fejl og opdatér PROJECT.md med beslutningerne. Rapportér kort, hvad der er ændret, og hvilke kontroller der faktisk blev gennemført. Ingen commit, push eller deployment.
