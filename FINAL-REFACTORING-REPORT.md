# BornQuiz – afsluttende kvalitetssikring og refaktoreringsevaluering

13. december 2026 · Trin 5

**Anbefaling. Afslut den brede eksamensrefaktorering.** Gennemfør en lille, særskilt rettelse af rumkoden før næste release. De største gevinster er allerede realiseret, især serverstyret progression og point, færre netværkskald og færre værdier, der skal ændres sammen i React. Den resterende kompleksitet er koncentreret i multiplayerens WebSocket-livscyklus og den fælles indgang i `QuizFlow`. En yderligere kontraktændring til singleplayer kan forenkle et helt forløb, men gevinsten berettiger først en ny regressionstest efter eksamen.

## 1. Før og efter

En linje er en fysisk linje inklusive kommentarer og mellemlinjer. Som i de oprindelige analyser er `src/backendConfig.js` og backendens eksekverbare konfigurationsfiler opgjort særskilt. Billeder og SVG'er er filer uden for linjeregnskabet. Tests, dokumentation, låsefiler, cache og byggeoutput står uden for applikationskode. Eftertallene er målt i den aktuelle arbejdsmappe inklusive de godkendte lokale ændringer.

| Frontend | Før, oprindelig arbejdsmappe | Før, direkte Git-måling | Efter, direkte måling | Ændring fra oprindelig |
|---|---:|---:|---:|---:|
| JavaScript | 197 | 164 | 124 | −73 |
| JSX | 1.479 | 1.466 | 1.253 | −226 |
| CSS | 1.517 | 1.517 | 1.299 | −218 |
| HTML | 13 | 13 | 13 | 0 |
| **Applikationslinjer** | **3.206** | **3.160** | **2.689** | **−517 (16,1 %)** |
| Applikationsfiler | 40 | 38 | 36 | −4 |
| Visuelle aktiver | 14 | 14 | 9 | −5 |
| Testfiler | 5 | 4 | 4 | −1 |

De 40 oprindelige applikationsfiler fordeler sig på 6 JavaScript-, 20 JSX-, 13 CSS- og 1 HTML-fil. De 36 aktuelle fordeler sig på 4, 19, 12 og 1. JavaScript og JSX fylder nu 1.377 linjer tilsammen. Trin 4 står for 250 af de 517 sparede linjer, hvoraf 32 var JavaScript og JSX.

Den historiske kolonne bygger på analysernes filregnskab for den daværende arbejdsmappe. Git-kolonnen er genmålt fra frontend `2c537f3`. De 46 ekstra linjer i den oprindelige arbejdsmappe kan afstemmes fil for fil. `LobbyScreen.jsx` havde 13 flere linjer, `multiplayerData.js` og `questionData.js` tilføjede 32 og 24, og `singleplayerData.js` var 23 linjer kortere. Den nøjagtige lokale udgave fra dengang er dokumenteret i afrapporteringen. [Oprindeligt filregnskab](REFACTORING-ANALYSIS.md#4-filregnskab) · [Frontendanalysens metode](FRONTEND-REFACTORING-ANALYSIS.md#1-grundlag-og-kortlægning)

| Backend | Før, oprindelig arbejdsmappe | Før, direkte Git-måling | Efter, direkte måling | Ændring fra oprindelig |
|---|---:|---:|---:|---:|
| Java, ekskl. konfiguration | 2.686 | 2.651 | 2.696 | +10 |
| Indbygget klient (HTML, JS, CSS) | 785 | 785 | 0 | −785 |
| **Applikationslinjer** | **3.471** | **3.436** | **2.696** | **−775 (22,3 %)** |
| Eksekverbar Java-konfiguration | 343 | 343 | 340 | −3 |
| **Inklusive konfiguration** | **3.814** | **3.779** | **3.036** | **−778** |

Backendens Git-kolonne er målt fra `4340155`. Differencen på 35 Java-linjer til den historiske arbejdsmappe kommer fra `QuizWebSocketController.java` (+36) og `User.java` (−1). Antallet af backendens applikationsfiler gik fra 50 til 47. Frontend og backend tilsammen gik fra 6.677 til 5.385 applikationslinjer efter den historiske optælling. [Oprindeligt backendregnskab](REFACTORING-ANALYSIS.md#backendens-applikationskode)

**Filer fjernet eller samlet.** Den indbyggede klient bestod af `src/main/resources/public/index.html`, `script.js` og `style.css` i backend. Frontenden fjernede `multiplayerData.js` ved overgangen til ensartede serverbeskeder og `QuestionErrorBoundary.jsx`, da almindelige datafejl blev håndteret ved transportgrænsen. `singleplayerAnswer.js` og den resterende transport i `singleplayerData.js` blev samlet i `quizData.js`. `questionData.js` deler nu de brugbare felttjek mellem spilformer. Frontenden fjernede også `App.css`, `hero.png`, `react.svg`, `vite.svg`, `public/icons.svg` og `public/favicon.svg`. Historiske Git- og arbejdsmappeforskelle forklarer, hvorfor de to små datafiler fra førregnskabet ikke begge står som slettet i Git.

### Hooks og de største komponenter

Hookkald er talt i produktionskilden, så én objekt-state tæller én gang. Det historiske totaltal stemmer med den direkte Git-måling.

| Komponent | Linjer før → efter | useState før → efter | useEffect før → efter | useRef før → efter |
|---|---:|---:|---:|---:|
| Hele frontenden | 3.206 → 2.689 | 44 → 19 | 5 → 4 | 8 → 5 |
| `LobbyScreen` | 279 → 231 | 13 → 1 | 1 → 1 | 2 → 1 |
| `QuizFlow` | 264 → 163 | 12 → 4 | 1 → 1 | 2 → 1 |
| `QuizConfiguration` | 233 → 219 | 6 → 3 | 2 → 1 | 1 → 0 |
| `LeaveQuizButton` | 97 → 75 | 2 → 0 | 0 → 0 | 3 → 3 |
| `QuestionScreen` | 84 → 81 | 0 → 0 | 0 → 0 | 0 → 0 |

## 2. Hvad der faktisk er blevet enklere

| Arbejdspakke | Ændring og vurdering |
|---|---|
| 3A | Én brugerflade i React og én listebaseret filterkontrakt. Sletningen af den indbyggede klient sparede 785 linjer og fjernede en separat vej til spil og vedligeholdelse. Java udvælger stadig spørgsmål og validerer filtre. |
| 3B | Java sender deltagerliste, `canStart`, fremdrift, næste værtsaktion og sorterede rækker med placering. React slipper for de efterfølgende REST-opslag og for selv at udlede den næste spilhandling og regne placeringer ud. |
| 3B.2 | Bekræftelse lukker forbindelsen og sender brugeren hjem. Serveren håndterer medlemskab og øvrige spilleres konsekvenser. Ventetilstanden for en særskilt afgangskvittering og dens fejlhåndtering er væk. |
| 3C | Oprettelsen inkluderer første runde. Svarkvitteringen leverer feedback, samlet score og slutmarkering med maksimumpoint, så slutresultatet kan tegnes direkte. Den særskilte render-boundary og flere specialiserede HTTP-fejlstier er fjernet. |
| 3D | Oprettelse, deltagelse og svar deler quiztransport med timeout. Java returnerer stabile fejlkoder og nominelle point. `QuestionScreen` bruger korrekt svar-id direkte og er gået fra 16 til 13 props. |
| 4 | Ubrugt styling og debugkald er fjernet. Guiden har én tilstand for kategorihentning. Tilbagevalg, indsendelseslås og tastaturfokus blev bevaret. |

**REST.** I et almindeligt singleplayerspil med fem spørgsmål gik antallet af spilrelaterede kald fra 16 til 10 efter 3C. I dag er det ét oprettelseskald, fem svarkald og fire læsninger af næste runde. Kategorier og kontoendpoints ligger uden for tallet. React bruger `X-Quiz-Token` ved læsning af en runde og indsendelse af svar. Det dokumenterede statusendpoint findes til øvrige klienter. Antallet 16 er historisk, og forløbet med 10 kan læses direkte ud af dagens kode. Browserprøven målte særskilt det ene oprettelseskald og de fem svarkald. [3C-afrapportering](SINGLEPLAYER-QA.md#arbejdspakke-3c) · [QuizFlow.jsx](src/components/QuizFlow.jsx#L45)

**WebSocket.** Klienten sender stadig tekstkommandoer som `AUTH`, `START`, `ANSWER`, `NEXT` og `CONTINUE`. Serveren sender nu JSON med `type` og eventuelle `data`. REST udsteder billetten, og serveren registrerer gæsten ved godkendelse af forbindelsen. Den åbne forbindelse leverer derefter deltagerliste, runder, feedback og stilling. `ANSWER_RECEIVED` går kun til den spiller, hvis svar er accepteret. Java beregner point, håndhæver frister og kontrollerer værtens kommandoer. Browseren oversætter tid og næste handling til nedtælling og dansk knaptekst. [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L23) · [Backendens beskedkontrakt](../Quiz/README.md#multiplayer-websocket)

## 3. Kritisk kodegennemgang

**LobbyScreen.** Faldet fra 13 states til én er en reel gevinst. En `QUESTION` erstatter hele den gamle runde, og den aktive type afgør, hvilken skærm der tegnes. Det forebygger glemte nulstillinger ved nye spørgsmål og giver en læsbar overgang til pointtavlen. Den funktionelle `setGame` ved svar og feedback sammenfører nye hændelser med den seneste runde. Der er stadig mange opgaver i én effect. Den åbner og autentificerer, synkroniserer ur, validerer pakker, opdaterer state og rydder op. At udtrække en generisk WebSocket-hook ville stadig kræve de samme protokolbeslutninger. Feltvalideringen kan beskæres lidt, især hvor singleplayer allerede bruger samme rundeform. [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L23)

**QuizFlow.** Gevinsten er færre netværksovergange og færre løse felter. `game.round` samler det, der skal nulstilles ved et nyt spørgsmål. Den officielle score kommer i kvitteringen, og `correctCount` er en lokal resultattæller. Komponenten har dog både fælles oprettelse og deltagelse, multiplayerhåndtering ved vellykket join, singleplayertilstand og navigation. At bruge stiens tekst til at afgøre succesgrenen er kompakt, men sværere at forklare end tre navngivne handlinger. `submitting` driver UI'et, og `requestPending.current` lukker hullet mellem to eventkald inden ny render. Brug begge formål i forklaringen. En fælles dispatch eller reducer vil her give indirection for en lille samling faste overgange. [QuizFlow.jsx](src/components/QuizFlow.jsx#L22)

**QuizConfiguration.** Tre tilstande har tydeligt formål. Trin, valg og kategoriudfald kan læses hver for sig, og trintjek bygger på muligheder, brugeren faktisk kan vælge. Genforsøg går gennem samme effect. Objektspredning, dynamisk egenskabsnavn og arrayudskiftning i `toggleSetting` skal kunne forklares til eksamen. De erstatter gentagne event-handlere for de samme to typer valg. `Options` genbruges fem steder og har konkrete visningsopgaver. Den ekstra fokusfunktion er en stabil callback-ref, og `key={step}` sikrer, at overskriften monteres for hvert trin. [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx#L21)

### Øvrige JavaScript- og JSX-filer

| Filer | Vurdering |
|---|---|
| `main.jsx`, `App.jsx`, `backendConfig.js`, `HomePage.jsx`, `UserChoicePage.jsx` | Browserbootstrap og to samlede rutegrene med genbrug af de samme undersider. `key` adskiller konto- og spiltilstand ved skift mellem indgange. Direkte `Link` og `Navigate` er tilstrækkelige. URL-markøren hører til browserhistorik og eksisterer kun i singleplayer-klienten. |
| `AccountScreen.jsx`, `LoginScreen.jsx`, `RegisterScreen.jsx`, `JoinScreen.jsx`, `quizSettings.js` | Kontrollerede felter, formular-events og visningsvalidering er lette at følge. Kontoformularerne gentager markup og state. Den lokale navnekontrol understøtter øjeblikkelig feedback og erstatter ingen serverkontrol. |
| `quizData.js`, `questionData.js` | Den fælles timeout dækker også læsning af body. `null` kan betyde afbrudt kald eller ulæselig body afhængigt af feltet. Skeln med `response?.ok` og `response.data`. Brugbare svarmuligheder, score og frist er værd at beskytte. Dobbeltkontrol af samme rundeform er et bedre oprydningsmål end bredere validering. |
| `QuestionScreen.jsx`, `QuestionProgress.jsx`, `DifficultyIcon.jsx`, `QuestionTimer.jsx` | Præsentation af svar, fremskridt og korrekthed. Timingen bruger browserens monotone ur, intervaloprydning og CSS-animation. Skjulte felter reserverer plads til feedback, så en kortere JSX-gren kan give synligt layoutskift. `useId` kobler fremdriftsmærkat til bjælken. |
| `ResultScreen.jsx`, `singleplayerResults.js`, `MultiplayerLeaderboard.jsx` | Lokal andel, illustration, resultattekst, medalje og dansk pointformat er præsentation. `findLast` vælger det højeste relevante resultatniveau. De to multiplayerlayouts viser de samme serverrækker med forskellig struktur og tilgængelighed. |
| `LeaveQuizButton.jsx`, `QuizInterrupted.jsx` | En native dialog med kontrolleret fokus og én simpel afbrydelsesskærm. Refs bruges til DOM-handlinger og kræver ingen ekstra state eller protokol. |
| `vite.config.js`, `eslint.config.js`, `test/*.js` | Vite og lint har en tynd konfiguration. Testene dækker ruter, serverdata, transport og feedback gennem Node og statisk React-rendering. De faktiske browserforløb supplerer testene ved at køre events, fokus, navigation og flere klienter. |

**Udviklingsprincipper.** Forretningsreglerne har én autoritativ ejer, og afgørende regler håndhæves også uden React. Serveren ejer filtre, rumoptagelse, hostrolle, rettidige og gyldige svar, point, rangering og tidspunktet for offentliggørelse. Klienten ejer formularvalg, klikrespons, navigation, fokus, danske tekster og visuel tid. Det er i tråd med Thin Client, Fat Server. Den fælles quiztransport er lille og konkret. Duplikationen i kontoformularerne er den største let genkendelige DRY-afvigelse. Serverens større rumkode skal vurderes ud fra samtidighed, medlemskab og oprydning. En generisk klientabstraktion, reducer eller flytning af visuel formatering til Java giver lille eller negativ gevinst for forståeligheden.

## 4. Fund og konkrete muligheder

Besparelserne er skøn over nettolinjer i produktionsfrontend. De er angivet pr. forslag. Overlappende ændringer kan påvirke samme linjer.

### SLUT-01 · Gyldig rumkode afvises med mellemrum

**Observeret i browser.** Med en korrekt rumkode og mellemrum omkring den blev **Deltag i multiplayer** aktiv, og serveren svarede, at koden ikke blev fundet. Den samme kode uden omgivende mellemrum virkede. Koden validerer `roomCode.trim()` ved indsendelse, men sender den oprindelige værdi. Trim koden én gang og brug den samme værdi til knaptilstand og payload. **Frontend 0–1 ekstra linje. Backend 0.** Gør det muligt at følge den kontrollerede værdi direkte. Mellemrumsrettelsen ændrer hverken rumkapacitet, billetudstedelse eller godkendelse. **Anbefaling. Gennemfør nu** som en lille særskilt fejlrettelse. [JoinScreen.jsx](src/components/JoinScreen.jsx#L9) · [QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L242)

### SLUT-02 · Samme rundeform tjekkes to steder

Singleplayer bruger `isRound` til spørgsmål og fremdrift, mens multiplayer gentager de samme tjek i `QUESTION` og lægger validering af tidsgrundlaget ovenpå. Brug den samme kontrol af rundeformen begge steder. Lad tjek af frist blive ved multiplayer. Hold hjælperen tæt på de fælles datafelter, så WebSocket ikke behøver at kende REST-klienten. **Frontend 2–5 linjer sparet. Backend 0.** Gevinsten er én forklaring af, hvilke data et brugbart spørgsmål kræver. Bevar synlig afbrydelse for manglende svarmuligheder og ubrugelig fremdrift. Klienttjek giver ingen spilleradgang. **Anbefaling. Udskyd** til en naturlig ændring af rundekontrakten. [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L68) · [quizData.js](src/components/quizData.js#L32)

### SLUT-03 · Afviste multiplayerkommandoer har ingen særskilt brugerreaktion

Java udsender `ERROR` ved afviste kommandoer. Modtageren opdaterer skærmen ved efterfølgende ordinære serverhændelser og ved lukning. For eksempel kan et sent svar afvises, hvorefter spilleren må vente på den ordinære feedback. Det er en statisk observation, og browserforløbene endte som forventet. Hvis brugerne oplever tvetydige afslag, så tilføj en dansk, handlingsrelevant reaktion for de få afslag, som ændrer deres næste skridt. **Frontend 0 linjer sparet, anslået 4–10 ekstra. Backend eventuelt en stabil fejlkode.** Klienten kan forklare afslaget uden at gætte ud fra engelsk tekst. Serveren skal fortsat håndhæve fase, adgang og frist. **Anbefaling. Udskyd** til et konkret brugerproblem viser behovet. [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L44) · [QuizWebSocketController.java](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L214)

### SLUT-04 · Slutknappen kan træffe valget ud fra kvitteringen

`QuizFlow` bruger `feedback.finished` til at vælge resultat eller næste kald. `QuestionScreen` bruger sidens indeks og total til samme beslutning om standardteksten. Giv singleplayer en knaptekst baseret på `finished` gennem den eksisterende `nextLabel`-prop, som multiplayer allerede bruger. **Frontend 0–2 linjer sparet. Backend 0.** Én kilde til knap og handling gør det lettere at følge slutningen af spillet. Bevar alle tre multiplayertekster og adskillelsen mellem tekst og tilladte serverkommandoer. **Anbefaling. Udskyd** til næste ændring af spørgsmålsvisningen. [QuizFlow.jsx](src/components/QuizFlow.jsx#L94) · [QuestionScreen.jsx](src/components/QuestionScreen.jsx#L68)

### SLUT-05 · Singleplayer kan få næste runde i svarkvitteringen

Java har allerede flyttet indekset, når klienten modtager feedback. Ved et klik på **Næste spørgsmål** henter React den næste runde og holder en særskilt `isAdvancing`-tilstand. En udvidet svarkvittering kunne inkludere næste runde, som klienten viser, når spilleren vælger **Næste**. **Frontend ca. 8–18 linjer og fire kald i en quiz med fem spørgsmål sparet. Backend en udvidet DTO og en koordineret læsning af næste runde.** Klikket bliver en lokal overgang, og serveren ejer fortsat rækkefølgen. Løsningen gør svarkaldet større og kan flytte en næste-runde-fejl til svarkvitteringen. Næste rundes korrekte svar må aldrig ligge i payloaden. Bevar individuel feedback, tokenkrav, nuværende svarlås og eventuelle API-brugere af det separate GET. **Anbefaling. Udskyd** til efter eksamen. [QuizFlow.jsx](src/components/QuizFlow.jsx#L77) · [QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L145)

### SLUT-06 · Antal rigtige er lokalt i singleplayer

`QuizFlow` lægger én til ved en accepteret korrekt kvittering. Java har autoritativ score og fremdrift, men dagens kontrakt kan ikke udlede antal rigtige af scoren alene, fordi spørgsmål har forskellig pointværdi. Java kan levere tælleren, hvis versionen senere gemmer svarhistorik eller en autoritativ akkumulator. **Frontend ca. 3–6 linjer sparet. Backend en tæller i kontrakten samt serverlagring med afklaret levetid.** En serverværdi fjerner en lokal beregning, men dagens lokale tæller er gennemskuelig og ændrer ingen point eller adgang. En flygtig servertæller skaber egne oprydnings- og genstartsproblemer. **Anbefaling. Bevar** tælleren til version 1.0. [QuizFlow.jsx](src/components/QuizFlow.jsx#L86) · [QuizStatusDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizStatusDTO.java)

### SLUT-07 · Kontoformularerne har fortsat overlap og ubrugt kontodata

Login og registrering gentager to felter, submit og fejltekst. Kontoindgangen læser fortsat `id` og `token` fra login og gemmer dem sammen med navnet. Efter fjernelsen af debugkaldet bruger spillets visninger navnet. Saml én kontospecifik formular, når den endelige model er afklaret, og bevar kun kontoegenskaber, som de aftalte klienthandlinger bruger. **Frontend ca. 30–40 linjer sparet ved formularsamling, marginalt ved alene at fjerne ubrugt variabeldata. Backend afhænger af den planlagte kontokontrakt.** En formular giver én forklaring på input og submit. Kontotoken, rollevalidering og separate deltagertokens kræver stadig deres tilsigtede sikkerhed. **Anbefaling. Udskyd** til den allerede planlagte kontopakke. [AccountScreen.jsx](src/components/AccountScreen.jsx#L19) · [LoginScreen.jsx](src/components/LoginScreen.jsx#L4) · [RegisterScreen.jsx](src/components/RegisterScreen.jsx#L4)

### SLUT-08 · Kategorier har særskilt fetch og ingen egen tidsfrist

Guiden henter kategorier med en effect, annullering ved navigation og direkte genforsøg ved fejl. Et kald, som bliver ved med at afvente svar, har ingen tildelt applikationstidsfrist. Den almindelige afvisning og genforsøg virkede i browseren. En genbrugelig transport med tidsfrist kunne omfatte kategorier, hvis der opstår et konkret behov. Bevar i så fald annullering ved afmontering. **Frontend 0–4 linjer sparet ved genbrug eller få ekstra ved en isoleret tidsfrist. Backend 0.** Samme fejlforløb kan være nemmere at forklare, men en generisk transport med flere signaler kan gøre guiden sværere at læse. **Anbefaling. Bevar** den lille separate effect til eksamen. [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx#L77) · [quizData.js](src/components/quizData.js#L17)

## 5. Eksamensmæssig vurdering

**Singleplayer er det letteste komplette eksempel.** Et klik i `QuestionScreen` videregiver et svar-id til `QuizFlow`. Event-handleren låser klikket og sender JSON med deltagertoken. Java returnerer korrekt svar, point og en slutmarkering. `setGame` sætter feedback, score og den lokale tæller. React tegner svarmarkering og fortsætknap. På sidste spørgsmål bruger resultatvisningen de modtagne værdier direkte. Forklar det normale forløb først, og forklar derefter timeout, afbrydelse og URL-markør hver for sig. [QuestionScreen.jsx](src/components/QuestionScreen.jsx#L31) · [QuizFlow.jsx](src/components/QuizFlow.jsx#L77)

**Multiplayer er det mest krævende eksempel.** Et klik sender en kommando på en allerede godkendt socket. Klienten viser det lokale valg med det samme. Serveren kvitterer for et gyldigt svar og sender fælles feedback, når fasen er færdig. Hændelserne opdaterer den eksisterende state, og en ny `QUESTION` erstatter den helt. Værtens næste klik udløser en serverstyret overgang til nyt spørgsmål, pointtavle eller slutstilling. Den sværeste forklaring er, at kommando, kvittering og faseovergang er tre hændelser, mens REST-forløbet har ét svar på ét kald. Værtsrolle og deadlines hører til serveren, og browserens timer er en visning. [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L68)

Prioritér disse emner til eksamen.

1. **Kontrollerede felter og ét trin ad gangen.** Vis `JoinScreen` og et enkelt trin i `QuizConfiguration`. Forklar input, props, arrays med `map`, betinget rendering og hvorfor et valg bliver i state ved Tilbage.
2. **Et svar fra klik til ny visning.** Vis `QuestionScreen`, `QuizFlow.submitAnswer` og `quizData`. Forklar `await`, JSON, ét state-skift og forskellen på en ref til kliklås og state til synlig knaptilstand.
3. **En effekt med oprydning.** Begynd med kategorifetch og brug derefter `LobbyScreen`. Forklar hvad afhængighederne betyder, hvorfor socketen gemmes i en ref, og hvorfor lyttere og timers skal ryddes op.
4. **Læs den avancerede syntaks i almindeligt sprog.** Destructuring, objektspredning, dynamiske feltnavne, optional chaining, `findLast`, funktionelle state-opdateringer og callback-refs er de konstruktioner, der typisk kræver et ekstra eksempel. Gennemgå resultattabellen og den lokale timer til sidst.

Props, kontrollerede felter, `map`, lokale event-handlere og simpel rendering er passende efter syv ugers undervisning. Socket-opsætning, synkronisering via `performance.now()`, tidsafbrudt fetch, faser og browserhistorik ligger højere. De sidste emner er afgrænsede og har konkrete opgaver. Samlet er singleplayer velegnet som gennemgående eksamenseksempel. Multiplayer er en god udvidelse, hvis ét konkret rundeforløb vises uden at gennemgå alle fejltilfælde samtidigt.

## 6. Regressionstest

Prøverne blev kørt lokalt mod arbejdsudgaven. Edge kørte headless ved 390 og 1.200 px med et isoleret Vite-build, Javalin, en separat PostgreSQL-container og syntetiske danske spørgsmål. Der blev brugt loopback og midlertidige testkonti. Browserprøverne gennemløb de faktiske React-ruter med REST og WebSocket. Første browserkørsel ramte en syntaksfejl i testværktøjets selector for pointtavlen. Efter rettelse blev hele browsersekvensen kørt igen og bestod uden ufangede JavaScript-fejl i appen.

| Afviklet kontrol | Resultat |
|---|---|
| Frontend `npm test`, ESLint og Vite-build | 46 tests bestod. ESLint og build bestod. |
| Maven JAR-build | Bestod. |
| Maven-tests | 51 bestod, herunder 14 WebSocket-integrationstests. 0 fejl, 0 afbrudte og 0 sprunget over. |
| `git diff --check` i begge projekter | Bestod. Git viste de forventede advarsler om eksisterende LF/CRLF-linjeskift. |
| Opsætning | Fire trin, fokus, validerede valg, tilbage/frem i guiden, kategorier og alle fem sværhedsgrader. Afvist kategorikald gav **Prøv igen**, og næste forsøg hentede kategorierne. Vælg alle og Fravælg alle virkede. |
| Singleplayer | Fem spørgsmål med fire rigtige og ét forkert, feedback og slutresultat. Gentaget oprettelse under forsinkelse sendte ét oprettelseskald. Der gik fem svarkald gennem nettet trods et gentaget første klik. Retur til forsiden og oprettelse af en ny quiz viste standardvalg. |
| Browserhistorik og forbindelsestab | Ægte browser-Tilbage og Frem i den aktive singleplayer førte til den aftalte afbrydelse. Genindlæsning gav afbrydelse. Afbrudt netværk under et svarkald gav en synlig fejl og en fungerende vej hjem. |
| Multiplayer, Klassisk | Ti spørgsmål, tre spillere, lobby med levende liste, nedtælling fra 5 til 1, timer, feedback, mellemtavle og slutstilling. Værten fik 30 point. To spillere på 0 delte andenpladsen og fik sølv. Et hurtigt gentaget join gav én forespørgsel. Ukendt og mellemrumsomgivet kode gav fejl. Den rene gyldige kode virkede. |
| Multiplayer, Hastighedsbonus | Ti spørgsmål med tre deltagere ved start. Én deltager bekræftede afgang under første spørgsmål, og de to resterende gennemførte med fælles pointtavle og slutstilling. Værtens score lå i det forventede interval for de korrekte svar. Timeren blev skjult ved feedback, og point stod ikke på spørgsmålsvisningen. |
| Værtens afgang | **Bliv** returnerede fokus. Bekræftet værtsafgang under et spil gav afbrydelse hos begge gæster. Genindlæsning hos værten afbrød en anden lobby for begge gæster. |
| Konti og lokal adgang | Registrering, login og log af via begge indgange bestod. Lokalt gav `/auth/me` 401 uden token og 200 med gyldigt JWT. Singleplayerrunden gav 403 uden deltagertoken og 200 med token. Første spørgsmål afslørede ikke korrekthedsflag i svarmulighederne. |
| Lokal server efter fjernet klient | Rodstien gav HTTP 404. `/categories` gav 200. |

**Afgrænsning af bevis.** Maksimumskapacitet, samtidige optagelser, autoriserede kommandoer, afvisning af sene svar, tavse forbindelser og timing af scoreoffentliggørelse er dækket i Java-tests. De blev ikke hver især gentaget med ti browserfaner. Browserprøverne dækkede Edge og to viewportbredder. Trin 4's pixelprøver er tidligere verificering, særskilt fra denne funktionelle browserregression. Produktionsmiljø, længere belastning, fysiske mobiler og øvrige browsermotorer indgik ikke. **Eksterne sundhedstjek efter fjernelsen af den indbyggede klient skal verificeres før deployment.** Et lokalt 404 og et fungerende lokal-API siger kun noget om den lokale applikation. [Tidligere singleplayer-QA](SINGLEPLAYER-QA.md) · [Tidligere multiplayer-QA](MULTIPLAYER-QA.md)

## 7. Resterende fejl og kendte begrænsninger

| Status | Forhold |
|---|---|
| **Reel, afgrænset fejl** | SLUT-01. En rumkode, som kopieres med omgivende mellemrum, passerer formularens kontrol og afvises derefter. Almindelig indtastning og gyldig kode virkede. |
| **Acceptabel version 1.0** | En afbrudt quiz genoptages ikke, og værtsrollen overdrages ikke automatisk. Ved tavst netværksbrud afhænger de andre spilleres besked af serverens konstatering af forbindelsestabet. Afbrydelse i singleplayer har en klientmæssig markør og ingen særskilt serveroprydning i denne arbejdspakke. Tidligere M4 observerede uafsluttede serversessioner. Koden er gennemgået i trin 5, men databaseposterne efter afgang blev ikke genmålt. |
| **Acceptabel, afgrænset robusthed** | UI'et har ingen lokal render-boundary for ukendte programmeringsfejl. Kald med usikker besvarelse afbryder spillet og gensender ikke automatisk. Ukendt beskedtype har ingen generel handling. Relevante kendte datafejl har vedligeholdte grænsetjek. |
| **Efter eksamen** | Overvej næste runde i svarkvitteringen, serverlagring af mere spilstatus, tidsfrist for kategorikald og udvalgte multiplayerafslag ved dokumenteret behov. Vurdér oprydning af efterladte sessionsrækker og begrænsning af gentagne rumkodeforsøg før bredere drift. Sidstnævnte er en historisk QA-anmærkning, som ikke er belastningstestet her. |
| **Planlagt særskilt** | Kontomodellen og kontoformularerne. Den fungerende konto bruger brugernavn og adgangskode. `PROJECT.md` beskriver e-mail og separat visningsnavn. Det er den kendte M5-afvigelse. Den lokale kontoindikator kan også leve længere end JWT'et i en åben fane, jf. M3. Gyldigt JWT og manglende token blev genprøvet. Udløbet JWT blev ikke genprøvet i browseren. Den større æstetiske omlægning, indholdsarbejdet og PWA-fasen er planlagt separat. |

De bedst underbyggede forbedringer før eksamen er at rette den konkrete rumkodefejl og bruge tiden på at forklare de eksisterende spilovergange. En samlet omskrivning af lobbyen, timeren eller kontoformen nu vil sprede regressionen over flere grænser. Planlæg en særskilt ændring af singleplayerkontrakten, hvis færre netværksovergange igen bliver et prioriteret mål.
