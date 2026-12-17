
# BornQuiz 1.0 – Administration af spørgsmål

Administratorer åbner **Administration** fra forsiden. Her kan de oprette kategorier og spørgsmål, forhåndsvise og importere en JSON-fil samt søge, filtrere, sortere og vedligeholde banken. Banken viser 25, 50 eller 100 rækker ad gangen og viser antal matches og samlet antal spørgsmål. Inline-redigering genbruger formularen fra manuel oprettelse og import. Rækkevisning og filtre er desktop-first, og den manuelle formular tilpasser sig telefonbredde.

## Arkitektur og dataintegritet

- **Adgang.** Den eksisterende login- og refreshrespons sender kontoens rolle til React. Den bruges til navigation. Alle `/admin/*`-endpoints kontrollerer den aktive session og rollen i backend, og administrative svar caches ikke. Den offentlige spørgsmålsrute indeholder fortsat svarmuligheder uden facitmarkering. [Adgang i backend](../Quiz/src/main/java/bybjerrum/controller/QuestionAdminController.java) · [Adgang i React](src/App.jsx)
- **Bank og import.** Backend validerer spørgsmål, svar, kategorier og billeder, og PostgreSQL filtrerer og henter kun én resultatside til klienten. En transaktionslås serialiserer redaktionelle skrivninger og dubletkontroller. Slutimporten validerer hele det valgte sæt igen og gemmer det i én transaktion. Fil og forhåndsvisning lever kun i den aktive browservisning. [Service](../Quiz/src/main/java/bybjerrum/service/QuestionAdminService.java) · [Importformat](QUESTION-IMPORT-FORMAT.md)
- **Revisioner.** Redigering og ændring af sværhedsgrad gemmer en erstatningsrække til fremtidige quizzer. Tidligere versioner med de oprindelige svar og point bliver i databasen. Det gælder også, hvis en quiz vælger et spørgsmål, mens en administrator redigerer. I banken vises ét stabilt spørgsmåls-id, og backend bruger revisions-id’et til at afvise ændringer af en forældet version. Hurtige pileklik på samme række gemmes i rækkefølge. Deaktivering påvirker fremtidig udvælgelse, og genaktivering findes under **Inaktive**. Personlig historik læses og skrives med det oprindelige spørgsmåls-id. [Spiludvælgelse](../Quiz/src/main/java/bybjerrum/dao/QuestionDAO.java) · [Historik](../Quiz/src/main/java/bybjerrum/dao/QuestionHistoryDAO.java)
- **Billeder.** Filvalg og træk og slip accepterer PNG og JPEG på op til 15 MiB før optimering. Serveren kontrollerer formatet, begrænser kilden til 48 megapixel og en kant på 16.000 pixels og dekoder store billeder i reduceret opløsning. Resultatet bevarer proportioner, EXIF-orientering og PNG-gennemsigtighed. Den længste kant er højst 1.280 pixels, og JPEG gemmes ved ca. 85 % kvalitet. PostgreSQL gemmer kun den optimerede version i samme transaktion som spørgsmålet. Tidligere versioners billeder bevares til historiske og igangværende quizzer. Den enkelte spørgsmålsanmodning har 21 MiB til Base64 og felter, mens batchimport stadig har højst 8 MiB. Importeditoren optimerer en valgt billedfil i backend inden forhåndsvisning, uden at gemme den. [Billedvalidering](../Quiz/src/main/java/bybjerrum/service/QuestionImageUpload.java) · [Spørgsmålsskærm](src/components/QuestionScreen.jsx)
- **Eksisterende data.** Legacy-spørgsmål bevarer indhold og relationer. De nye valideringskrav gælder ved manuel oprettelse, fuld redigering og import. OpenTDB-kode og den særskilte integration er fjernet. Med den nuværende versionsstrategi vokser databasen ved redigering, fordi historiske revisioner og deres billeder bevares. Oprydning er en særskilt driftsopgave, hvis lagringsforbruget senere gør det nødvendigt.

## Deployment

Anvend migrationen [add-question-administration.sql](../Quiz/docs/add-question-administration.sql) på den aktuelle BornQuiz-database, før den nye backend startes. Den opretter billedtabellen og tilføjer felter med standardværdier, så gamle spørgsmål bevares som aktive. Der er intet særskilt lagringssystem eller nye servervariabler til administrationen. Sørg for plads i PostgreSQL og i den almindelige databasebackup.

Brug ét godkendt driftsvindue. Sikr backup, gammel frontend og backendimage. Hold Watchtower tilbage før publicering, afslut igangværende rum og anvend migrationen med stoppet quizbackend. Start og verificér backend før frontend. Afprøv administration med den udpegede konto, og prøv både almindeligt spil og et billedspørgsmål. Tildel administratorrollen én gang via den eksisterende autoriserede driftsprocedure, og log ind igen efter tildelingen. Brug den eksisterende Google-konfiguration og deploymentmekanisme.

Ved rollback før administrative skrivninger kan den gamle release bruges med gendannet før-release-skema. Ved rollback efter skrivninger skal den gamle backend fortsat bruge den gamle databasesnapshot eller en separat, afprøvet tilbageførselsdatabase. Den gamle udvælgelseskode kender ikke `active` og `replaced` og kan ellers vælge arkiverede revisioner. Bevar den nye database til afstemning, hvis der er kommet spørgsmål, konti eller spildata efter skiftet.

## Verifikation

| Kontrol | Resultat |
| --- | --- |
| Frontend | 61 automatiserede tests, ESLint og Vite-produktionsbuild bestod. |
| Backend og migration | De 12 målrettede tests bestod i isoleret PostgreSQL, inklusive adgangskontrol, billeder, redigering under quiz, import af 500 spørgsmål, samtidige dubletforsøg, deaktivering/genaktivering og sideinddeling ved 10.000 spørgsmål. En særskilt gentest bestod efter tilføjelse af en fremprovokeret databasefejl på anden række i en import. Ingen af de to rækker blev gemt. |
| Browser | Chrome kørte rigtig frontend og backend mod en særskilt PostgreSQL-container. Ved 390 px bestod administratorlogin, manuel billedoprettelse og **Gem og opret næste**. Ved desktopbredde bestod importforhåndsvisning, import, søgning og hurtige ændringer af sværhedsgrad. I singleplayer og multiplayer blev alle fem runder besvaret og det gemte billede vist. Multiplayer brugte to uafhængige browserprofiler og rigtige WebSocket-forbindelser. |
| Fuld backend-suite og produktionspakning | Maven `package` bestod med 120 tests, heraf 33 WebSocket-tests. En efterfølgende målrettet kørsel bestod med den eksplicitte injektion af databasefejl under import. Pakken `target/app.jar` blev verificeret med de nye administrationsklasser og uden de fjernede OpenTDB-klasser. |

De indledende kontroller fandt en JPA-projektion, der krævede en boxed id-type, og en skemasammenligning, der skulle tage højde for de nye kolonner. De målrettede gentest bestod efter rettelserne. Browserprøvens lokale launcher manglede først quizmotorens testnøgle. Gentesten med korrekt lokalt testmiljø bestod. Produktionslogin, Caddy og deployment indgik ikke.

## Ændrede områder

- Frontendens nye administrationskomponenter og CSS ligger i `src/admin/`. `App.jsx`, forsiden og den delte spørgsmålsskærm er opdateret. Routingtesten dækker adminadgangen.
- Backendens nye administrationscontroller, DAO, services og billedentitet suppleres af ændringer i appopstart, kontorespons, spørgsmålsvisning, udvælgelse og historik. Integrationstests dækker administration, migration og den eksisterende spiladfærd.
- OpenTDB-provider, DTO’er og importservice er fjernet sammen med den direkte `commons-text`-afhængighed. Begge README-filer, projektspecifikationen, HTTP-eksemplerne og importvejledningen er opdateret.

## Rettelser efter manuel afprøvning

Dubletter har egne konfliktbeskeder. Tekniske fejl logges i backend, og administrationen viser dansk feedback. Både billed- og JSON-filer kan slippes på det markerede område eller vælges via filvælgeren. Ukendte kategorier kan oprettes direkte i importvisningen, og filen kontrolleres igen med de eksisterende redigeringer og fravalg.

De 12 målrettede Maven-tests, backendens produktionspakning, 61 frontendtests, ESLint, Vite-build og `git diff --check` bestod. Billedtestene dækkede EXIF-rotation, nedskalering, PNG-gennemsigtighed og afvisning af ugyldige og for store filer. I lokal Chrome blev et opskaleret foto, suppleret med JPEG-kommentarsegmenter til ca. 8 MiB, uploadet og vist ved 1.280 × 853 pixels. Browserprøven dækkede også træk og slip, filvalg, kategorioprettelse med bevarede rettelser og fravalg, tabelombrydning og billedvisning i begge spilformer.
