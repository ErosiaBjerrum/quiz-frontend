# BornQuiz – eksamensorienteret analyse af React-frontenden

BornQuiz bruger allerede genkendelige React-mønstre til de fleste skærme. Det svære til eksamen er at følge et helt spil gennem `QuizFlow` og `LobbyScreen`. De modtager data, udleder serverens spilfase og vedligeholder flere tilstande, der skal ændres sammen. Den bedste forenkling er at lade serveren fortælle, hvilket spørgsmål spilleren er på, og hvilke spilhandlinger der nu er mulige. React kan så vise den aktuelle visning og håndtere spillerens input.

Frontenden har **3.206 applikationslinjer**. Med de foreslåede ændringer er **ca. 2.650–2.800 linjer** realistisk, heraf **ca. 1.370–1.490 linjer JSX og JavaScript**. Ren frontendoprydning kan bringe totalen ned på ca. **2.760–2.860 linjer**. En stor del af den synlige besparelse kommer fra ubrugt CSS. Den største gevinst for eksamen kommer fra færre tilstande, færre netværksforløb og tydeligere svar fra serveren.

## 1. Grundlag og kortlægning

Gennemgangen tager udgangspunkt i den opdaterede [frontend-AGENTS.md](AGENTS.md), [backend-AGENTS.md](../Quiz/AGENTS.md) og [PROJECT.md § 12](PROJECT.md#12-ui-and-architecture). Den revurderer [REFACTORING-ANALYSIS.md](REFACTORING-ANALYSIS.md) med frontendens forståelighed som mål. Den gennemgår React-kilder og styles, følger de relevante REST- og WebSocket-kald i Java og bruger tidligere QA-resultater til at skelne mellem afprøvede fejl og antagelser om sjældne fejl. Kodegennemgangen er statisk. Test- og browserresultater i de tidligere QA-rapporter er historiske.

Linjetallene er fysiske linjer med kommentarer og mellemlinjer i den aktuelle projektmappe, inklusive lokale kildefiler. Frontendens Git-udgangspunkt er `2c537f3`, backendens `4340155`. Backendens indbyggede klient hører til backendprojektet. Billeder og SVG'er opgøres som aktiver. Lokale installationer, byggeoutput og cache ligger uden for regnskabet.

| Gruppe | Filer | Linjer | Indhold |
|---|---:|---:|---|
| JSX | 20 | 1.479 | React-komponenter, routing og opstart |
| JavaScript | 6 | 197 | Quizdata, settings, svar, validering og resultater |
| CSS | 13 | 1.517 | Global styling og CSS Modules, inklusive ubrugt kode |
| HTML | 1 | 13 | Vites indgang `index.html` |
| **Applikationskode** | **40** | **3.206** | JSX, JavaScript, CSS og HTML |
| Tests | 5 | 666 | JavaScript under `test/` |
| Konfiguration | 9 | 149 | Inkl. `src/backendConfig.js` på 2 linjer, Vite, ESLint, manifest og deploy |
| Dokumentation | 6 | 1.012 | Eksisterende dokumenter, inklusive den første refaktorrapport |
| Genereret låsefil | 1 | 2.565 | `package-lock.json` |
| Visuelle aktiver | 14 | — | SVG og rasterbilleder |

### De mest krævende filer

| Fil | Linjer | Hvor læsningen bliver svær |
|---|---:|---|
| [LobbyScreen.jsx](src/components/LobbyScreen.jsx) | 279 | 13 state-værdier, 2 refs og 1 effect. Samme effect ejer forbindelsen, beskeder, ur, deltagerkald og afvikling. Skærmvalget ligger senere i filen og afhænger af rækkefølgen af flere betingelser. |
| [QuizFlow.jsx](src/components/QuizFlow.jsx) | 264 | 12 state-værdier, 2 refs, 1 effect og 2 router-hooks. Den fælles indgang står for kontodebugging, opret/deltag, singleplayer, svarfejl og browserhistorik. |
| [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx) | 233 | 6 state-værdier, 2 effects og 1 ref. Guiden blander trinskift, kategorier og netværksfejl, og den fælles option-komponent har flere former for input og præsentation. |
| [LeaveQuizButton.jsx](src/components/LeaveQuizButton.jsx) | 97 | 3 refs, 2 id-hooks og 2 state-værdier. Den konkrete dialogadfærd er forståelig. Det svære er at forklare samspillet mellem ventetilstanden og lobbyens promise om afgang. |
| [QuestionScreen.jsx](src/components/QuestionScreen.jsx) | 84 | 16 props og flere kombinationer af feedback, timer, ventetekst og handlinger. Komponenten har ingen egne state-hooks, men dens visningskontrakt kræver mange skift i læserens fokus. |
| [Screen.module.css](src/components/Screen.module.css), [MultiplayerLeaderboard.module.css](src/components/MultiplayerLeaderboard.module.css) | 358 / 201 | Førstnævnte blander formular, runde og lobby og ændrer en fælles forælders layout. Sidstnævnte har to forskellige, aftalte præsentationer af stillingen og formgivning af medaljer. |

Kilderne har **44 `useState`-kald, 8 `useRef`-kald og 5 `useEffect`-kald**. De tre største komponenter står for 31 af state-kaldene. Antallet er talt i kilden, så ét samlet objekt tæller som ét kald uanset antal felter. De fleste effects er begrundede af noget uden for React, såsom WebSocket, fetch, URL eller en timer. Den største besparelse kommer fra at fjerne parallelle beskrivelser af samme spiltilstand og gøre overgange lettere at følge. [React om effects og oprydning](https://react.dev/reference/react/useEffect#connecting-to-an-external-system).

## 2. Den anbefalede ansvarsfordeling

| Ansvar | Nuværende konkret situation | Foreslået ejer |
|---|---|---|
| Adgang, optagelse, svar og point | Java kontrollerer deltager, vært, faser, svarfrist og point. | Bevar på serveren. Visningsdata må kun styre, hvilke knapper React viser. |
| Fremdrift | Serveren ejer indekset. React tæller selv multiplayer-spørgsmål, og singleplayer læser fuld status ved hvert **Næste**. | Serveren sender indeks, total og tilladt næste spilhandling ved de overgange, hvor React har brug for dem. |
| Aktiv deltagerliste | Serveren signalerer ændring. Frontenden henter en liste og holder styr på rækkefølgen af svarene. | Serveren sender en opdateret liste over aktive deltagere på den godkendte forbindelse. React viser den. |
| Rangering | Serveren sender score pr. navn. React og den indbyggede klient beregner samme placeringer. | Serveren sender sorterede rækker med placering. React formaterer tal og viser medaljer. |
| Tidsvisning | Serveren håndhæver fristen, og React synkroniserer sit ur og viser en glidende bjælke. | Bevar serverens frist og browserens visuelle nedtælling. Serveren sender tidsgrundlaget. |
| Formularer og brugerfejl | React validerer valg, læser forskellige fejlformater og omsætter enkelte engelske fejlstrenge. | React viser hjælp ved felterne og en dansk fejl ved afslag. Serveren ejer reglerne og kan returnere stabile fejlkoder. |
| Netværksfejl og oprydning | React ejer timeout og socketluk ved ubrugelige data. Serveren opdager tavst tab og rydder rummet. | Bevar ansvaret i begge ender. Serveren kan sende et domæneafslag, mens browseren selv må registrere, at den mangler et brugbart svar. |
| Visning, navigation og input | React styrer menu, guidetrin, klikket svar, fokus, dialog og browserhistorik. | Bevar lokalt. En server må gerne bestemme, om spilleren *kan* fortsætte, mens React bestemmer, hvordan det vises. |

### Konkrete kontrakter at afprøve

**Singleplayer.** Et oprettelsessvar kan indeholde session, fremdrift og første spørgsmål. En svarkvittering kan indeholde feedback, samlet score og `finished` eller tilsvarende serverafgjort slutstatus. Ved **Næste** hentes det næste spørgsmål med serverens indeks og total. Ved **Se resultatet** hentes slutstatus. Det giver ét almindeligt læsekald pr. overgang i stedet for status efterfulgt af spørgsmål. En enkel lokal tæller kan stadig vise antal rigtige. Modellen gemmer pt. score og indekset, men DTO'erne giver ingen korrekt-tæller, og totalscoren kan ikke bruges til at udlede antallet for blandede sværhedsgrader. En ændring af historik eller datamodel er unødvendig for denne forenkling. [QuizController.java, oprettelse og spørgsmål](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L31), [QuizService.java, svar og status](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L164), [QuizAnswerResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizAnswerResponseDTO.java#L8), [QuizStatusDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizStatusDTO.java#L8).

**Multiplayer.** Start med data, som serveren allerede beregner. Send én deltagerliste ved godkendelse og ved ændringer, og lad spørgsmål og feedback bære serverens spørgsmålsnummer samt den næste handling. Brug en lille typekode, f.eks. `NEXT_QUESTION`, `SHOW_LEADERBOARD` eller `SHOW_RESULT`, som React oversætter til dansk knaptekst. Send pointtavle og slutresultat som sorterede rækker. Hvis dette stadig efterlader en svær modtager, kan React siden få én gennemgående JSON-form med kendte beskedtyper, frem for dagens blanding af præfikser og ubeskrevet spørgsmåls-JSON. Deltagerens billet sendes fortsat ved godkendelse, og korrekt svar sendes først i feedbackfasen. En eksisterende klient med tekstbeskeder kan understøttes af en aftalt protokolversion med fælles spilregler på serveren. [QuizWebSocketController.java, godkendelse](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L165), [QuizWebSocketController.java, progression](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L255), [QuizWebSocketController.java, feedback og spørgsmål](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L395).

Spørgsmål, rundehændelser og kvitteringer er nok. En individuel svarkvittering sendes stadig kun til den spiller, der svarede. Rummets øvrige deltagere får korrekt svar ved fælles feedback og den samlede score ved pointtavle eller slutstilling. Versionsvalg kan være en separat, ikke-hemmelig oplysning, mens deltagerens token fortsat kun følger den aftalte autentificering.

## 3. Fund og forslag

Effekterne er skøn over nettolinjer i produktionskode. Et plus i backendkolonnen angiver ekstra kode på serveren. Testændringer og migrationer er uden for skønnene. Rækkefølgen nedenfor grupperer de konkrete fund efter ansvar; beregningen i afsnit 5 angiver, hvilke nettoskøn der kan lægges sammen.

### FE-01 · Fjern ubrugt CSS og skabelonaktiver

`App.css` på 184 linjer er efterladt fra Vite og har ingen aktiv import. `.stats`, `.stats > div`, `.stats dt` og `.stats dd` ligger tilbage i det fælles stylesheet. En af dem deler en selektorblok med den aktive spillerliste. Favicon i `index.html` er `bornquiz.png`, og forsiden bruger `quiz-hero.jpg`. De to `vite.svg`-filer, `react.svg`, `hero.png`, `icons.svg` og `favicon.svg` har ingen fundne aktive referencespor i kilden. [App.css](src/App.css#L1), [main.jsx](src/main.jsx#L1), [Screen.module.css, gammel statistik](src/components/Screen.module.css#L215), [index.html](index.html#L5), [HomePage.jsx](src/pages/HomePage.jsx#L1).

**Fjern.** Slet den ubrugte CSS og bevar `.players > li` med dens aktive deklarationer. Slet skabelonaktiver efter kontrol af eventuelle direkte offentlige links. **Frontend 203–212 linjer sparet. Backend 0.** Det bliver lettere at finde de CSS-regler, der faktisk vises. Ingen normal spilvisning eller adgangsregel afhænger af de ubrugte regler. Et direkte gammelt link til et slettet offentligt ikon vil kunne forsvinde. Billedfilerne indgår ikke som sparet applikationskode.

### FE-02 · Login og registrering kan bruge én konkret formular

`LoginScreen` og `RegisterScreen` bruger hver 42 linjer på to kontrollerede felter, den samme submit-handler og den samme fejlvisning. `AccountScreen` vælger allerede formular og endpoint. At læse tre komponenter for samme indsendelse giver mere arbejde end selve formularen kræver. [LoginScreen.jsx](src/components/LoginScreen.jsx#L4), [RegisterScreen.jsx](src/components/RegisterScreen.jsx#L4), [AccountScreen.jsx](src/components/AccountScreen.jsx#L19).

**Forenkl.** Lad `AccountScreen` bruge én kontospecifik formular, hvor registreringstilstanden vælger overskrift, knaptekst og endpoint. Behold to simple input-states eller brug de navngivne felter direkte ved submit. En generisk formularkomponent for hele appen giver flere beslutninger uden et konkret behov. **Frontend 32–43 linjer sparet. Backend 0.** Det bliver ét svar at forklare til eksamen, når der spørges, hvordan credentials sendes. Login, registrering og de tilhørende redirects bevares, og autorisationen ligger fortsat i Java. Et muligt fremtidigt særskilt e-mail- og visningsnavneflow vurderes, når kontokontrakten er afklaret.

### FE-03 · Fjern Test JWT fra spillets brugerflade

Begge indgange sender `onVerifyToken` ned fra `QuizFlow`. Handlingen skriver status og svar i konsollen. Den giver ingen normal brugerhandling og viser ikke et udløbet token meningsfuldt. Kontoens login og quizdeltagerens token har hver deres eksisterende opgave. [QuizFlow.jsx, debugkald](src/components/QuizFlow.jsx#L45), [QuizFlow.jsx, props](src/components/QuizFlow.jsx#L249), [JoinScreen.jsx](src/components/JoinScreen.jsx#L54), [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx#L150), [singleplayerData.js, deltagerheader](src/components/singleplayerData.js#L11).

**Fjern.** Fjern knapper, prop og klientkald. Behold log af og den dokumenterede serverrute `/auth/me`. **Frontend 18–23 linjer sparet. Backend 0.** Kontoflowet får én mindre sidevej gennem begge spilindgange. Brugeren mister kun det manuelle debugtjek fra UI'et. Udløbet konto-JWT og afvigelsen fra den aftalte e-mailmodel er fortsat særskilte kontoafklaringer beskrevet i tidligere QA. [SINGLEPLAYER-QA.md, M3 og M5](SINGLEPLAYER-QA.md#oprindelige-fejl-og-robusthed).

### FE-04 · Browserhistorikken er en funktionel kontrakt med lidt nødvendig routingkode

`App` har to parallelle grene med samme struktur og et `key` pr. flow, så quiztilstand nulstilles ved skift mellem oprettelse og deltagelse. HashRouter, relative links og redirects har hver en funktion. URL-markøren `aktiv=1` giver en afbrydelsesskærm efter genindlæsning eller Frem tilbage til en afbrudt singleplayerquiz. Det er fristende at erstatte den med lokal state, som forsvinder netop i disse situationer. [main.jsx](src/main.jsx#L7), [App.jsx](src/App.jsx#L11), [UserChoicePage.jsx](src/pages/UserChoicePage.jsx#L6), [QuizFlow.jsx, URL](src/components/QuizFlow.jsx#L31), [QuizFlow.jsx, afbrydelsesvisning](src/components/QuizFlow.jsx#L219), [SINGLEPLAYER-QA.md, M2](SINGLEPLAYER-QA.md#m2--browsernavigation-under-singleplayer--11-december-2026).

**Bevar.** Forklar de to indgange, `key` og den ene URL-markør. Når singleplayer får et tydeligere komponentansvar i FE-14, placeres browsermarkøren tæt på dét forløb. **Frontend 0 linjer prioriteret her. Backend 0.** Ingen nye route-abstraktioner eller ekstra URL-parametre er nødvendige. Genindlæsning, Tilbage/Frem, afbrudt quiz og normal slutnavigation skal fortsat opføre sig som aftalt. Den eksisterende afgrænsning for åben singleplayerhistorik på serveren behandles i FE-21.

### FE-05 · Fire guidetrin behøver én enkel tilstand for kategorihentning

Guiden gemmer indstillinger på tværs af trinnene, hvilket passer til opgaven. For kategorier har den både data, fejlflag og et tal, der kun ændres for at få en effect til at køre igen. Alle hidtidige trin kontrolleres gennem en liste af betingelser med `slice().every()`. `Options` bruges fem steder og er reel genbrug, selv om den kombinerer beskrivelse, ikon, radio og afkrydsning. [QuizConfiguration.jsx, felter](src/components/QuizConfiguration.jsx#L20), [QuizConfiguration.jsx, state og hentning](src/components/QuizConfiguration.jsx#L41), [QuizConfiguration.jsx, indsendelse](src/components/QuizConfiguration.jsx#L108), [QuizConfiguration.jsx, genforsøg](src/components/QuizConfiguration.jsx#L188).

**Forenkl.** Gør kategoriernes tilstand til én lille værdi for indlæser, klar eller fejl, og lad **Prøv igen** kalde den samme navngivne hentefunktion. Brug én effect for første hentning og behold en lille oprydning, hvis der kan komme et forsinket svar efter navigation. Gør trinkontrollen eksplicit, og lad indsendelsen stadig kontrollere den samlede opsætning. **Frontend 8–17 linjer sparet. Backend 0.** Formularen kan forklares ud fra trin, valg og kategorier. Bevar samtlige valg, fokus på det nye trin, værdierne ved Tilbage og et genforsøg ved almindeligt netværksproblem. Bevar serverens selvstændige kontrol af filtre.

### FE-06 · Ens opstartskald bruger tre forskellige fejlformater

`startQuiz`, `createMultiplayerRoom` og `joinMultiplayerRoom` har samme JSON-POST, men singleplayer læser altid JSON, rumoprettelse undersøger medietypen, og deltagelse læser rå tekst. Et bestemt engelsk fejlbudskab sammenlignes som tekst. Deltagerformularen har ingen indsendelsestilstand, så hurtige klik kan give flere billetkald og konkurrerende svar i klienten. En deltager registreres først, når WebSocket godkendes. [QuizFlow.jsx, startkald](src/components/QuizFlow.jsx#L60), [QuizFlow.jsx, deltagelse og fejl](src/components/QuizFlow.jsx#L115), [JoinScreen.jsx, submit](src/components/JoinScreen.jsx#L14), [QuizController.java, billet](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L51).

**Forenkl.** Genbrug én lille funktion for de tre opstartskald med en enkel fejltekst, som den ansvarlige formular viser. Tilføj en indsendelseslås til deltagelse. Bevar de forskellige succesdata eksplicit i de tre handlinger. **Frontend 6–14 linjer sparet. Backend 0** med nuværende kontrakt. Stabile JSON-fejlkoder for kendte afslag kan senere erstatte tekstsammenligningen, anslået **yderligere 0–5 frontendlinjer sparet og +12–25 backendlinjer**, uden for det samlede skøn. Koden bliver nemmere at følge fra klik til ny visning. Almindelige fejl får fortsat en tydelig besked. En fremmed fejlbody fra en proxy kan bruge en fælles dansk fejl i stedet for en særskilt tolkning.

### FE-07 · Gør multiplayerens aktive skærm til én læsbar beslutning

`LobbyScreen` gemmer separat nedtælling, spørgsmål, pointtavle, slutstilling og afbrydelse. Ny runde nulstiller flere af dem, og rendergrenen med slutresultat eller pointtavle ligger før det stadig gemte spørgsmål. Selve lobbyen fylder kun den nederste del af filen. [LobbyScreen.jsx, state](src/components/LobbyScreen.jsx#L13), [LobbyScreen.jsx, rundeskift](src/components/LobbyScreen.jsx#L112), [LobbyScreen.jsx, visning](src/components/LobbyScreen.jsx#L187), [LobbyScreen.jsx, lobby](src/components/LobbyScreen.jsx#L236).

**Forenkl.** Saml den aktive visning som f.eks. `{ screen: "question", ... }` med felter for den relevante runde. Ved et nyt spørgsmål erstattes den gamle visning i samme state-opdatering. Brug ét klart sted til at vælge komponent og et lille fælles afsnit for knaphandlinger. Behold transportref og oprydning. En ref bruges her til socketen, fordi en aktuel forbindelse skal kunne tilgås ved klik. **Frontend 10–22 linjer sparet. Backend 0.** Denne besparelse omfatter lokal state og rendervalg. Den omfatter ikke senere forenklinger af serverens meddelelser. Slutstillingen skal stadig kunne læses efter normal transportlukning, og gentagen effect-oprydning i udviklingsmiljøet skal fortsat lukke sin egen socket. [React om Strict Mode og effect-oprydning](https://react.dev/reference/react/useEffect#my-effect-runs-twice-when-the-component-mounts).

### FE-08 · Send deltagerlisten på den forbindelse, serveren allerede har godkendt

`READY` og `PARTICIPANTS_UPDATED` får klienten til at starte et REST-kald. Et løbenummer sorterer overlappende svar fra. Fejl i listelæsning ender i konsollen, så en vært kan stå med en tom eller forældet liste, indtil næste hændelse. Serveren kan allerede udlede aktive spillere fra åbne forbindelser og har en ordnet deltagerliste. [LobbyScreen.jsx, REST-læsning](src/components/LobbyScreen.jsx#L34), [LobbyScreen.jsx, hændelser](src/components/LobbyScreen.jsx#L80), [QuizWebSocketController.java, aktive forbindelser](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L73), [QuizService.java, deltagerliste](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L322).

**Flyt til backend.** Send listen ved godkendelse og ved medlemsændring til rummets godkendte forbindelser. Hold deltagerlisten og `canStart` afledt af samme godkendte medlemskab. WebSocket-meddelelsen kan være additiv, og det eksisterende REST-endpoint kan bevares til andre klienter. **Frontend 15–24 linjer sparet. Backend +18–34.** Det fjerner en helt separat fetch-livscyklus fra lobbyen. Det legale kapacitetskrav og værtsretten kontrolleres stadig ved `START`. Senere REST-svar kan ikke overskrive en nyere liste, fordi React ikke længere bruger dem i dette forløb. Dårlige eller manglende serverdata følger den enkle afbrydelse i FE-13.

### FE-09 · Gør serverens progression og mulige handlinger eksplicitte

React tæller spørgsmål med `previous + 1` og ser på `% 5` for at sætte den særlige knaptekst. Java kender allerede indeks, pointtavlefase og hvornår værten må gå videre. Knapfunktion og visning bliver dermed besluttet i to kodelag. [LobbyScreen.jsx, lokal tæller](src/components/LobbyScreen.jsx#L119), [LobbyScreen.jsx, næste knap](src/components/LobbyScreen.jsx#L215), [QuizWebSocketController.java, videre](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L255), [QuizService.java, værtsrettighed](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L517).

**Flyt til backend.** Send serverens spørgsmålsnummer og total, og send næste handling i den fase, hvor den er relevant. React beholder dansk knaptekst og deaktiveret tilstand under behandling. **Frontend 8–16 linjer sparet. Backend +12–26.** Man kan aflæse næste trin direkte af svaret i stedet for at udlede det fra gammel state. Faseberegningen ved sidste spørgsmål eller hvert femte spørgsmål ændres ikke. Serveren kontrollerer fortsat rollen ved hvert kald, og handlinger i payloaden kan aldrig give ekstra rettigheder.

### FE-10 · Gør beskedformatet entydigt og behold en lille klientmodtager

Den aktuelle modtager splitter teksten i `READY`, `CLOCK:`, `COUNTDOWN:` m.m., håndterer kendte hændelser i en if-kæde og sender de resterende tekster til `readMultiplayerData`. Den funktion forsøger at udlede typen igen og parser eventuelt et JSON-fragment. Serveren kan sende `ERROR:`, som React eksplicit springer over. Det betyder f.eks., at en afvist værtskommando i et afvigende forløb ikke får en brugerbesked her. [LobbyScreen.jsx, modtager](src/components/LobbyScreen.jsx#L75), [multiplayerData.js, tekst og JSON](src/components/multiplayerData.js#L9), [QuizWebSocketController.java, kommando og fejl](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L213).

**Flyt til backend.** Efter FE-08 og FE-09 kan den eksisterende server udsende en gennemgående JSON-form med et `type`-felt og få forskellige, navngivne hændelser. I React er én `try/catch`, én typefordeling og få håndteringer tilstrækkeligt. Saml synlige afslag på relevante brugerkommandoer i én simpel fejlvisning. Første leverance kan beholde klientens tekstkommandoer og modernisere de indgående hændelser. **Frontend 9–18 linjer sparet** ud over FE-07 til FE-09 og FE-13. **Backend +48–90** inkl. en enkel parallel udgående form, hvis den gamle klient fortsat understøttes. Det fjerner dobbelttolkning af præfikser og JSON. Et ukendt, korrekt indpakket, ikke-kritisk signal kan ignoreres. Ubrugelige beskeder for en kendt visning skal føre til en synlig fejl og lukning. Serverens medlemskontrol, native ping, lås, afgang og oprydning genbruges.

### FE-11 · Beregn placering på serveren og behold medaljerne i CSS

React sorterer point efter værdi, laver et sæt af unikke point og finder rang med `indexOf`. Den indbyggede browserklient har den samme placeringstype. Rækkefølgen har en konkret regel i specifikationen, mens medaljer, typografi og talformat er lokale præsentationsvalg. [MultiplayerLeaderboard.jsx, rangering](src/components/MultiplayerLeaderboard.jsx#L4), [script.js, ældre rangering](../Quiz/src/main/resources/public/script.js#L518), [QuizService.java, scoreliste](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L497), [PROJECT.md, Leaderboard](PROJECT.md#leaderboard).

**Flyt til backend.** Send rækker med navn eller stabilt deltager-id, score og placering, sorteret af serveren. React bruger en almindelig `map` for både pointtavle og slutstilling. **Frontend 6–10 linjer sparet. Backend +17–30.** Det er en lille linjegevinst og en større faglig gevinst, fordi fælles placeringer kun defineres ét sted. Bevar medaljerne for første til tredje plads, dansk talformat og næste *tætte* placering ved lighed. Kun aktive eller tilbageværende deltagere i den relevante fase indgår, og stilling frigives på samme tidspunkt som i dag.

### FE-12 · Afgang er den mest komplekse enkeltknap

`LeaveQuizButton` styrer fokus, Escape, pending og fejl. `leaveRoom` opretter et promise, gemmer en callback i en ref, bruger en særskilt timeout og afventer `QUIZ_LEFT` eller `LEAVE_FAILED`. Den registrerer også svigt gennem socketens lukning. Når en spiller lukker fanen, bruger serveren samme afgangsregler gennem sin lukkehåndtering. Kvitteringen gør det dog muligt at blive på siden ved fejl i registreringen af afgang. [LeaveQuizButton.jsx](src/components/LeaveQuizButton.jsx#L23), [LobbyScreen.jsx, kvittering](src/components/LobbyScreen.jsx#L141), [QuizWebSocketController.java, afgang](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L286), [PROJECT.md, afbrydelser](PROJECT.md#10-interruption-and-disconnection).

**Bevar i grundplanen.** Behold den native dialog og den tydelige forskel på vært og gæst. **Frontend 0 linjer sparet her. Backend 0.** Den valgfrie forenkling er at gå hjem og lukke forbindelsen efter bekræftelse. Det kan spare **34–50 frontendlinjer** uden at fjerne serverens nuværende afgangsvej. Det mister den synlige mulighed for at vente på og genforsøge en serverkvittering; andre spillere kan ved et brud vente på, at serveren bemærker lukningen. Ændringen kræver et selvstændigt produktvalg og indgår ikke i estimatet. En bekvem løsning som altid at stole på `beforeunload` vil ikke hjælpe det eksisterende forløb.

### FE-13 · Behold én nyttig datakontrol, og begræns de dobbelte domænetjek

Jeg vurderer QA-02 mere kritisk end ved implementeringen. At fange ugyldig JSON og lukke korrekt løste et reelt problem. Den nuværende parser bedømmer til gengæld en ukendt tekstbesked som fatal, og den delte spørgsmålsvalidering kræver både en kendt sværhedsgrad og unikke id'er, selv om Java leverer felterne fra spørgsmåls-DTO'en. Sværhedsikonet har allerede en fallback ved en ukendt sværhedsgrad. I den anden retning accepterer deltagerhentningen en vilkårlig array og bruger elementerne direkte i JSX. Den lille grænsekontrol bør fokusere på, hvad visningen faktisk skal bruge. [questionData.js](src/components/questionData.js#L11), [multiplayerData.js, formkontrol](src/components/multiplayerData.js#L3), [LobbyScreen.jsx, afbrydelse](src/components/LobbyScreen.jsx#L59), [LobbyScreen.jsx, navne i JSX](src/components/LobbyScreen.jsx#L246), [QuestionMapper.java](../Quiz/src/main/java/bybjerrum/mapper/QuestionMapper.java#L29).

**Forenkl.** Behold fanget JSON-læsning, obligatorisk spørgsmålstekst og brugbare svar, deltagernavne som tekst, brugbar pointtavle og en anvendelig tidsfrist. Vælg maksimal enkelhed for de resterende tjek, f.eks. en samlet afbrydelse for manglende felter. Fjern dobbelt optælling af svar-id'er og den fatale behandling af et ukendt sværhedsmærke. Ignorér ukendte kontrolhændelser, når de kan adskilles fra kendte, kritiske spilbeskeder. **Frontend 8–16 linjer sparet. Backend 0.** Dette skøn omfatter kun formvalidering og de mindre lokale kontrollag. Ukendte sværhedsgrader kan fremover vises uden ikon, og klienten diagnosticerer ikke alle internt producerede dublet-id'er. Et ukendt signal, der erstatter en forventet progression, kan blive ignoreret indtil en reel forbindelses- eller spilafbrydelse. Undgå gennem klientforenklingen at genindføre ufanget JSON-fejl ved `LEADERBOARD`, tom svarliste eller ubrugelig slutstilling.

### FE-14 · Singleplayer kan vise autoritativ fremdrift uden at læse fuld status under hver runde

`QuizFlow` opretter først quizzen og henter dernæst første spørgsmål. Efter et godkendt svar gemmer den feedback, score og et sæt af rigtige spørgsmål. Ved **Næste** læser den fuld status, kontrollerer den mod lokal fremdrift og henter derefter spørgsmålet. Det er meget kode omkring en brugerhandling, selv om serveren allerede har accepteret svaret og rykket sit indeks. [QuizFlow.jsx, første spørgsmål](src/components/QuizFlow.jsx#L60), [QuizFlow.jsx, svar og næste](src/components/QuizFlow.jsx#L156), [singleplayerData.js, status](src/components/singleplayerData.js#L30), [QuizService.java, svar](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L164).

**Flyt til backend.** Brug singleplayerkontrakten i afsnit 2. Lad almindelig **Næste** hente næste spørgsmål direkte med serverens fremdrift. **Se resultatet** kan stadig bruge `/status`. Gem én lokal rundeværdi med svaret eller feedbacken og en almindelig tæller for antal rigtige, opdateret én gang ved accepteret svarkvittering. Behold et direkte klikværn ved svaret; reducer først en ref, hvis dobbeltklik og langsomt svar viser samme adfærd. **Frontend 25–45 linjer sparet. Backend +15–30.** Skønnet omfatter bortfald af ekstra kald, redundant fremdriftskontrol og samling af singleplayertilstand. Kald til serveren sender fortsat deltagerens token, og serveren håndhæver svar og fremdrift. Risikoen er, at en forskel mellem klienttal og serverdata ikke længere diagnosticeres af et ekstra statuskald for hver overgang. Den aktuelle visning kommer til gengæld fra serverens egne data.

### FE-15 · Saml timeout og fejl i singleplayers REST-kald

`singleplayerData.js` og `singleplayerAnswer.js` har hver start og aflysning af timeout. Svarkaldet fortolker timeout, adgangsafslag, generisk afvisning og successvar. En `SyntaxError` i et vellykket svar kastes igen, og `submitAnswer` har kun `try/finally`. Koden kan derfor slippe en ulæselig, asynkron kvittering igennem uden en dansk fejlvisning. Ved øvrige `!ok` bruges generisk afvisning, så reglen om at give slip på låsen afhænger af, om serverens svar rent faktisk beviser, at svaret ikke er gemt. [singleplayerData.js](src/components/singleplayerData.js#L4), [singleplayerAnswer.js](src/components/singleplayerAnswer.js#L5), [QuizFlow.jsx, svar](src/components/QuizFlow.jsx#L156), [feedback.test.js, bl.a. svar-timeout](test/feedback.test.js#L105).

**Forenkl.** Brug én lille funktion til deadline og læsning af svarbody, og lad de få relevante spiludfald føre til godkendt feedback, brugbart afslag eller afbrydelse. En HTTP-fejl, et timeout-svar og en afskåret body kan holdes adskilt dér, hvor det påvirker spillerens næste handling. Ved usikkerhed om gemt svar vises afbrydelse med **Til forsiden**. En sikker og kendt afvisning kan låse op. **Frontend 12–20 linjer sparet. Backend 0.** Dette gælder helpers og fejlforgrening, mens kaldmønster og state tælles i FE-14. Specifikke diagnoser for usædvanlige mellemledssvar kan blive en mere generel dansk besked. Bevar timeout, token i headeren og reglen om at undgå automatisk genafsendelse af et svar.

### FE-16 · Fjern den lokale render-boundary, når datagrænsen virker

`QuestionErrorBoundary` er en klasse på 25 linjer med én anvendelse omkring singleplayerens spørgsmål. Den blev tilføjet efter en rigtig tom spørgsmålsskærm, men det konkrete tilfælde med en manglende svarliste bør fremover stoppes ved indlæsning. Den særlige klasse dækker renderfejl, mens asynkrone fejl i f.eks. svarkaldet håndteres af FE-15. Denne forskel er vigtigere for forståelsen end at kende klassens specielle React-metode. [QuestionErrorBoundary.jsx](src/components/QuestionErrorBoundary.jsx#L4), [QuizFlow.jsx, wrapper](src/components/QuizFlow.jsx#L239), [SINGLEPLAYER-QA.md, H3](SINGLEPLAYER-QA.md#h3--ugyldige-eller-mangelfulde-spørgsmålsresponser), [React om Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary).

**Fjern efter FE-13 og FE-15.** Lad almindelige fejl i JSON, netværk og forventede felter gå til den eksisterende fælles afbrydelsesskærm. **Frontend 26–28 linjer sparet. Backend 0.** Én specialiseret klasse og dens ekstra renderlag forsvinder. Det bevidste tab er fallback-knappen ved en uventet programmeringsfejl i selve undertræets render. Accepter kun denne begrænsning, når regressionen med manglende svarliste og den asynkrone JSON-fejl fortsat viser en kontrolleret afbrydelse.

### FE-17 · Gør spørgsmålsvisningens props mindre overlappende

`QuestionScreen` modtager både flag og værdier, der beskriver samme tilstand. Den prøver at finde korrekt svar via id, valgt id eller svartekst, selv om de nuværende produktionstransporter leverer et korrekt id i feedback. `QuestionProgress` accepterer helt manglende fremdrift og efterprøver at tallene kan vises, selv om de aktive kald fra opsætning og spil allerede er kendte. Feedback, ventetekst og skjulte pladsholdere bruges til at holde svarfelterne stabile. [QuestionScreen.jsx](src/components/QuestionScreen.jsx#L8), [QuestionProgress.jsx](src/components/QuestionProgress.jsx#L4), [QuizAnswerResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizAnswerResponseDTO.java#L8), [Screen.module.css, feedback](src/components/Screen.module.css#L159).

**Forenkl.** Behold den delte spørgsmålsvisning. Lad feedback have `correctAnswerId`, udled kun det synlige af allerede kendt state, og gør fremdrift til en enkel kontrakt i de normale skærme. Bevar en visuel fallback, hvor der er reel varians. **Frontend 5–10 linjer sparet. Backend 0.** Spørgsmålskomponenten bliver mere præsentation end fortolkning. Gamle eller kunstige svar uden id markeres ikke længere ved et match af tekst. Bevar markering med både farve og symbol, ventetekst, låst svar og placering af svar før og efter feedback. FE-09 står særskilt for serverens knapbeslutning.

### FE-18 · Browserens timer og dialogfokus har et konkret lokalt formål

`CLOCK`-svaret bruges til at oversætte deadline til browserens `performance.now()`. `QuestionTimer` har både en første værdi til CSS-animationen og en løbende værdi for sekunder og farve. Dialogen bruger `showModal()` og refs til fokus. Det er relevant browserkode, men urberegningen og animationsargumenterne kan forklares bedre end i dag. [LobbyScreen.jsx, ur](src/components/LobbyScreen.jsx#L80), [QuestionTimer.jsx](src/components/QuestionTimer.jsx#L4), [QuestionTimer.module.css](src/components/QuestionTimer.module.css#L18), [LeaveQuizButton.jsx, fokus](src/components/LeaveQuizButton.jsx#L23).

**Bevar.** Overvej én almindelig funktion for resterende tid og ellers lad nedtælling og dialog være små, adskilte eksempler på lifecycle og browser-API. **Frontend 0–4 linjer eventuelt sparet, 0 i grundplanen. Backend 0.** Ingen serveropdatering hvert sekund og ingen ny timer- eller modalabstraktion. En grovere lokal tick eller fjernet urjustering ville kunne give synligt afvigende tid eller forskudte farveskift. Serverens svarfrist og hastighedspoint er fortsat autoritative. Bevar fokus, Escape, bekræftelse og reduceret bevægelse, hvor det allerede er implementeret.

### FE-19 · Behold det visuelle resultat og den lille frontend-konfiguration

`ResultScreen` læser score og maksimumpoint og vælger en illustration og titel gennem seks deklarative poster i `singleplayerResults.js`. Den bruger visuelt format fra CSS. `DifficultyIcon` beregner en placering i en sprite. `QuestionScreen` bruger derimod selve rækkefølgen af danske sværhedsgrader til at vise den nominelle singleplayerscore, der også afgøres af serveren. [ResultScreen.jsx](src/components/ResultScreen.jsx#L6), [singleplayerResults.js](src/components/singleplayerResults.js#L8), [DifficultyIcon.jsx](src/components/DifficultyIcon.jsx#L3), [QuestionScreen.jsx, sværhedsgrad](src/components/QuestionScreen.jsx#L11), [QuizService.java, pointregler](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L122).

**Bevar.** Hold illustration, titel, talformat og medaljeklasse i React og CSS. `findLast` kan forklares som et opslag efter det højeste relevante niveau eller omskrives i almindeligt sprog, hvis samme grænsetilfælde bevares. Hvis den nominelle pointværdi skal have én autoritativ kilde, kan spørgsmåls-DTO'en levere et `basePoints`-felt, mens React stadig oversætter sværhedsgrad og viser ikonet. **Frontend 0 til ca. 3 linjer sparet, 0 i grundplanen. Backend 0, eller +2–8 for feltet.** Det er enklere at forklare ved at skelne mellem data og præsentation. Klienten skal ikke beregne eller godkende spillerens faktiske point, og et eksakt maksimum skal fortsat kunne give øverste titel.

### FE-20 · Flyt layoutansvar tættere på den enkelte skærm

Flere CSS Modules ændrer global `.screen-area` med `:has()`, og opsætningsguiden overskriver højde og afstand på flere måder. Spørgsmålsskærmen fordeler overskydende højde gennem flere gridrækker. Spillerlisten og opsætningsnavigationen har regler spredt flere steder. Skjult overskrift på forsiden, guidens legend og medaljens skærmlæsertekst har næsten samme skjuleteknik. [index.css, rammen](src/index.css#L45), [Screen.module.css, runde](src/components/Screen.module.css#L51), [Screen.module.css, lobbystil](src/components/Screen.module.css#L248), [QuizConfiguration.module.css](src/components/QuizConfiguration.module.css#L1), [QuestionProgress.module.css](src/components/QuestionProgress.module.css#L1), [HomePage.module.css](src/pages/HomePage.module.css#L8), [MultiplayerLeaderboard.module.css](src/components/MultiplayerLeaderboard.module.css#L146).

**Forenkl.** Behold en almindelig fælles ramme med bredde og afstand. Lad den enkelte skærm eller specifikke skærmklasse eje sine få særlige placeringer, saml gentagne deklarationer med samme kaskade, og genbrug én konkret klasse til visuelt skjult, tilgængelig tekst. Ryd op i én skærm ad gangen efter FE-01. **Frontend 20–42 linjer sparet. Backend 0.** Man skal åbne færre CSS-filer for at forstå bredden på én skærm. Bevar feedbackens plads, mobilstørrelser, lange danske navne, farver, medaljer, fokus og knapbredder. Tjek små skærme efter ændringen. Der kan være mindre kosmetiske forskelle i luft over skærmen, som holdet kan acceptere eksplicit.

### FE-21 · Bevar de backendregler, der gør en tynd klient mulig

Den midlertidige optagelsesbillet, rumlåsen og deltagerkontrollen forhindrer, at en mislykket åbning optager en plads eller bliver til en deltager efter start. Jettys aktivitetskontrol og oprydning af tomme rum sikrer blandt andet, at en tavs vært ikke efterlader andre på pointtavlen. Singleplayers serverlås, værtskontrol, autentificering og pointregler er tilsvarende forudsætninger for, at React kan være enkel. Browserens afbrydelse af singleplayer har allerede en dokumenteret begrænsning, hvor serverposten kan stå åben. [QuizWebSocketController.java, billet](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L65), [QuizWebSocketController.java, overvågning](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L198), [QuizWebSocketController.java, afgang og oprydning](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L286), [QuizService.java, svarlås](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L146), [MULTIPLAYER-QA.md, statiske fund](MULTIPLAYER-QA.md#statiske-fund), [SINGLEPLAYER-QA.md, M4](SINGLEPLAYER-QA.md#oprindelige-fejl-og-robusthed).

**Bevar.** Flyt data og visningskontrakter gennem disse mekanismer. **Frontend 0 linjer sparet. Backend 0 linjer sparet eller tilføjet i selve fundet.** Serverens grundlæggende sikkerhed, svarlås og centrale spilregler skal fortsat testes ved kontraktændringer. En singleplayer-post kan fortsat stå åben efter navigation, mens browseren viser afbrydelsen; der foreslås hverken browserbaseret genoptagelse eller oprydning af historiske data som del af frontendrefaktoreringen.

## 4. Sjældne fejl og revurdering af den første rapport

### Hvad robustheden koster i frontend i dag

| Kodespor | Synligt omfang | Hvad der kan undværes i version 1.0 |
|---|---|---|
| Lokal render-boundary | 25 linjer i filen plus 2 wrapperlinjer i `QuizFlow`. | Ca. 27 linjer for en dedikeret fallback ved ukendte programmeringsfejl, når de kendte datafejl håndteres i indlæsningen. FE-16. |
| Besked- og spørgsmålsvalidering | 32 linjer i `multiplayerData.js` og 24 i den fælles `questionData.js`. Heri ligger både nødvendig parsing og tjek af mere sjældne afvigelser i dataformatet. | Ca. 8–16 linjer fra skærpet afgrænsning af valideringen. Bevar kontrol af de felter, hvis fravær stopper den aktuelle visning. FE-13. |
| Statuskontrol | 8 linjer i `requestQuizStatus` sammenholder blandt andet server-id og præcis lokal fremdrift. | Behovet for sammenligning ved hver overgang forsvinder med et serverstyret svar. Linjerne indgår i FE-14, hvor der også spares et normalt netværkskald. |
| Konkurrerende deltageropslag | Hentefunktion, tæller og oprydning i `LobbyScreen` fylder en mindre del af effekten. | En serverbesked med listen fjerner selve konkurrencen. FE-08. |
| Afgangskvittering | `leaveRoom` fylder 26 linjer. Derudover har effekt og dialog ekstra beskeder, timeout og ventetilstand. | En stor del kan fjernes ved at acceptere manglende kvittering. Det er et særskilt produktvalg og er holdt uden for grundskønnet. FE-12. |

Det direkte, forsvarlige skøn for kode, som primært dækker sjældne render- og formfejl, er **34–44 linjer** fra FE-13 og FE-16. Timeout, fejl under almindelige netværkskald, korrekt socketlukning og beskyttelse mod at tælle ét svar to gange er fortsat relevante. Match af lokal status og håndtering af modsatrettede REST-svar egner sig bedst til at forsvinde ved at fjerne den dobbelte kilde til sandhed. Det giver en større besparelse uden at gøre det normale spil mere skrøbeligt.

### Hvilke anbefalinger skifter betydning nu

| Tidligere fund | Ny vurdering |
|---|---|
| R01–R02 om indbygget klient og gamle filtre | Deres udfasning kan mindske vedligeholdelse i backend, og den kan gøre en ny WebSocket-kontrakt lettere. Den sparer ingen af de opgjorte React-linjer. Eksamensforenklingen kan gennemføres med en aftalt kompatibel overgang. |
| R03–R07 om multiplayer-QA | QA-02's klientforsvar afgrænses mere præcist. Navnepolitik, adgangsbillet, samtidig optagelse, tavst forbindelsestab og registeroprydning bevares. I den tidligere opgørelse tilføjede QA-02 46 frontendlinjer netto. Hele tallet kan ikke fjernes forsvarligt. |
| R08–R10 om rum, visning og deltagere | Undlad at begynde med en omskrivning af serverens rumregister. Begynd med serverens udgående data og én simpel aktiv visning i React. Serveren kan bruge flere linjer, når det sparer klienten for eget fremdrifts- og henteforløb. |
| R11–R13 om afgang, singleplayer og fejl | Afgangskvittering er en valgbar begrænsning. Singleplayerens rutinemæssige ekstra statuskald og dobbelte timeout-kode er større eksamensproblemer. Fjern først render-boundary efter kontrol af den almindelige datagrænse. |
| R14–R18 og R26 om komponenter, opstart og CSS | Kontoformular, debugknapper og ubrugt CSS er første praktiske trin. Spørgsmålskomponenten, guidens fieldset og tilgængelig navigation er gode genbrugseksempler. Det er deres overlap og visningskontrakter, der kan beskæres. |
| R19–R25 og R27 om backendstruktur, algoritme, risiko og historik | Bevar backend som funktionelt grundlag. Områderne påvirker kun denne plan, hvor de ejer en regel eller en afgørende sikkerhedsgrænse for den tynde klient. |

## 5. Realistisk mål og rækkefølge

| Arbejdspakke | Fund i beregningen | Frontend sparet |
|---|---|---:|
| Ubrugt CSS, formularer og debug | FE-01, FE-02, FE-03 | 253–278 |
| Guiden, indgangskald, enkel spillestate og spørgsmålsvisning | FE-05, FE-06 med eksisterende API, FE-07 og FE-17 | 29–63 |
| Afgrænset validering og svarfejl | FE-13, FE-15, FE-16 | 46–64 |
| Lokal CSS-forenkling med browserkontrol | FE-20 | 20–42 |
| **Frontend alene** |  | **348–447** |
| Tyndere serverkontrakter | FE-08, FE-09, FE-10, FE-11 og FE-14 | 63–113 |
| **Frontend samlet** |  | **411–560** |

Skønnet giver **ca. 2.650–2.800 applikationslinjer**, ca. **13–17 %** under det aktuelle tal. Af besparelsen er **223–254 linjer CSS**. Den estimerede mængde JSX og JavaScript er **1.370–1.490 linjer** mod 1.676 i dag; HTML er i praksis uændret. Serverkontrakterne kan tilføje cirka **110–210 backendlinjer**, afhængigt af kompatibilitet med den eksisterende klient. Frontendgevinsten består også i færre tilstande og et enklere forløb, selv når den enkelte ændring fjerner få linjer. FE-12's valgfrie afgangsforenkling, FE-18's timer og FE-19's pointfelt er uden for regnestykket.

**Den største kilde til kompleksitet** er spilklientens fortolkning af data og styring af næste skærm. I multiplayer udleder `LobbyScreen` fremdrift og fase fra flere hændelser. I singleplayer skal `QuizFlow` samordne to HTTP-læsninger og lokal state ved næsten hvert næste spørgsmål. En mindre CSS-fil og én kontoformular er gode første resultater. De to spilforløb er de steder, hvor en enklere struktur gør størst forskel, når koden skal forklares.

1. **Start med sikre reduktioner.** Tag FE-01 til FE-03. Kør lint, frontendtests og build og prøv login, registrering og de to indgange i browseren. Disse ændringer har ingen afhængighed til Java.
2. **Gør lokal flowkode gennemsigtig.** Tag FE-05, FE-06, FE-07 og den smalle visningskontrakt i FE-17. Prioritér én skærmtilstand og få navngivne event-handlere. Behold routeradfærd og klientens klikværn. Afprøv særligt forsinket deltagelse, Tilbage/Frem og slutstilling efter normal transportlukning.
3. **Saml fejl ved grænsen.** Tag FE-13 og FE-15 før FE-16. Gentag tidligere QA-input med ugyldig pointtavle, manglende svarliste og en ulæselig kvittering efter et svarkald. Tjek høj prioritet på dobbeltklik, timeout uden gensendelse og fungerende retur til forsiden.
4. **Aftal de små serverkontrakter enkeltvis.** Start med deltagerliste, serverindeks og næste handling i FE-08 og FE-09. Tag derefter det direkte singleplayerforløb i FE-14. Rangering i FE-11 er en lille selvstændig ændring. En gennemgående JSON-form fra FE-10 tages, når den giver en enklere modtager efter de andre ændringer, og eksisterende klienters versionering er afklaret. Genbrug de serverprøver, der dækker samtidig optagelse, afgang, tavse forbindelser, svarfrist og adgang.
5. **Forenkl CSS med en konkret skærm som enhed.** Tag FE-20 efter at have målt udgangspunktet for lille og stor skærm. Afprøv lange navne, fire svar, tastaturfokus, farve og symbol ved feedback, resultatets 65 %-knap og stabil placering af svarene. Udskyd ændringer af afgang og datamodel, som kræver særskilte beslutninger.

### Faglig vurdering til eksamen

En stor del passer fint til syv ugers undervisning. Kontrollerede felter, props, simpel routing, `map` i stillingen, betinget rendering og en enkelt fetch er gennemgående og forklarlige. Den fælles spørgsmålsvisning, native formularer, velnavngivne komponenter og rollebeskrivelserne i afgangsdialogen er gode eksempler på anvendt frontend.

De to spilkomponenter ligger over det grundlæggende niveau, fordi man for at forklare ét klik samtidig skal kende Reacts rendercyklus, refs, browserhistorik, flere fejludfald og en tilstandsafhængig serverprotokol. `QuizConfiguration` er mellemgruppen. Den anvender enkle byggesten, men kræver et overblik over flere tilstande, et indlæsningsforløb og sammensat validering. CSS'en har samme profil. Fælles stilarter og CSS Modules er passende fagligt; flere krydsgående `:has()`-regler, variabler og skjulte pladsholdere kræver at kende hele layoutet.

Et godt eksamensniveau er opnået, når du kan vise en hel runde som **klik → kald → serversvar → én opdatering → nyt JSX**. Forklar først singleplayer med almindelige event-handlere og fetch. Vis derefter multiplayer som samme idé med beskeder, der kommer over en åben forbindelse. En lille socket-effect, én tydelig oprydning, almindelig lokal state og en ren spørgsmålsvisning giver stadig faglig substans. Det er tilstrækkeligt at kunne forklare, hvilke regler serveren leverer, og hvordan React bruger dem.
