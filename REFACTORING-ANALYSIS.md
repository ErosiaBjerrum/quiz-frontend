# BornQuiz – kritisk kodegennemgang

BornQuiz kan blive mærkbart enklere uden at sænke sikkerheden eller ændre det almindelige spil. Den største enkeltbesparelse kræver en produktbeslutning. Java-backenden leverer en ekstra browserklient på 785 linjer, som gentager spilforløbet i React og holder den gamle filterkontrakt i live. Beholdes begge klienter, er de bedste mål ubrugt stilkode, duplikerede kontoskærme og tilstand, der er spredt over flere variable i spilforløbene.

Spillets serverregler forklarer en del af kompleksiteten. En deltager skal være tilsluttet, et svar må kun tælle én gang, og svarfristen og pointene skal afgøres på serveren. Det er især dyrt at vedligeholde disse regler, når de afspejles i flere klienter, protokollag og tilstande. Vurderingen prioriterer grundlæggende sikkerhed, aftalt funktionalitet, forståelighed, vedligeholdelse og derefter håndtering af sjældne fejl.

## 1. Kortlægning

Gennemgangen begyndte med [frontendens AGENTS.md](AGENTS.md), [backendens AGENTS.md](../Quiz/AGENTS.md) og [PROJECT.md](PROJECT.md). Den omfatter den aktuelle arbejdsmappe med lokale ændringer og nye kildefiler. Git-udgangspunkterne er frontend `2c537f3` og backend `4340155`. Analysen er statisk. Testresultater omtalt i QA-dokumenterne stammer fra tidligere kørsler.

En linje er en fysisk linje i en fil, inklusive kommentarer og mellemlinjer. Applikationstallet omfatter Java, JavaScript, JSX, HTML og CSS, inklusive den indbyggede klient og spor fra Vite-skabelonen. Kodefiler til konfiguration er opgjort særskilt. Backendens `ApplicationConfig.java` indeholder også ruteregistrering og administratorkontrol og indgår derfor i selve kodegennemgangen. Billeder og SVG'er er visuelle filer uden for linjetallet. Byggefiler og cache i `dist`, `target` og `node_modules` samt ignorerede lokale filer er uden for optællingen. `package-lock.json` er vist særskilt. Rapporten selv indgår ikke i opgørelsen.

| Gruppe | Frontend | Backend | Samlet |
|---|---:|---:|---:|
| Applikationskode | 3.206 | 3.471 | **6.677** |
| Eksekverbar konfigurationskode | 2 | 343 | 345 |
| **Applikation med eksekverbar konfiguration** | **3.208** | **3.814** | **7.022** |
| Øvrig konfiguration og build-definitioner | 147 | 304 | 451 |
| Tests og manuelle HTTP-prøver | 666 | 2.208 | 2.874 |
| Dokumentation | 597 | 321 | 918 |
| SQL-script i dokumentationsmappen | 0 | 14 | 14 |
| Genereret låsefil | 2.565 | 0 | 2.565 |

| Frontendansvar | Linjer | Backendansvar | Linjer |
|---|---:|---|---:|
| Opstart og routing | 74 | Opstart | 12 |
| Forside, konti og deltagelse | 319 | HTTP og WebSocket | 712 |
| Quizopsætning | 426 | Ruter | 79 |
| Singleplayer og fælles indgang | 587 | Spilregler og importservice | 773 |
| Multiplayer | 609 | Databaseadgang | 437 |
| Fælles spilvisning | 824 | Datamodel | 279 |
| Global styling og Vite-rest | 367 | API- og importdata | 188 |
|  |  | Spørgsmålsmapping | 53 |
|  |  | Spørgsmålsimport | 99 |
|  |  | Tokenhåndtering | 54 |
|  |  | Indbygget browserklient | 785 |
| **Applikation i alt** | **3.206** | **Applikation i alt** | **3.471** |

React-projektets 1.517 CSS-linjer udgør knap halvdelen af frontendtallet. De fire centrale filer `QuizService.java` (595), `QuizWebSocketController.java` (420), `LobbyScreen.jsx` (279) og `QuizFlow.jsx` (264) indeholder tilsammen 1.558 linjer. Det fulde filregnskab står i afsnit 4.

## 2. Konkrete fund

Linjeestimater er nettoreduktion i den nuværende kildekode. De er intervaller, fordi den endelige læsbarhed afhænger af implementeringen. Når en ændring kræver en produktbeslutning, er det angivet sammen med det konkrete tab.

### R01 · Den indbyggede klient fordobler spillets brugerflade

Backendens statiske klient opretter rum, håndterer WebSocket, viser spørgsmål, afslører svar, beregner viste placeringer og håndterer resultatet. Rangeringen i `rankScores` er stort set den samme som i React. Klienten er stadig tilgængelig via Javalins registrering af statiske filer. Den kan kun oprette Klassisk og har sin egen fejl- og feedbackhåndtering. Det forklarer også, hvorfor QA-02 kan være rettet i React, mens den indbyggede klient stadig parser pointtavle og spørgsmål direkte. [ApplicationConfig.java, statiske filer](../Quiz/src/main/java/bybjerrum/config/ApplicationConfig.java#L116), [script.js, WebSocket](../Quiz/src/main/resources/public/script.js#L192), [script.js, placering](../Quiz/src/main/resources/public/script.js#L518), [MultiplayerLeaderboard.jsx](src/components/MultiplayerLeaderboard.jsx#L7), [MULTIPLAYER-QA.md, QA-03 og QA-S3](MULTIPLAYER-QA.md#reproducerede-fejl).

**Forslag og anbefaling. Fjern** den indbyggede klient, hvis React godkendes som eneste brugerflade, også til eksamen. Bevar det dokumenterede REST- og WebSocket-API ved første trin. Besparelsen er **785–787 linjer** fra tre filer og den tilhørende aktivering. Kompleksitetsgevinsten er meget høj, fordi én hel implementering forsvinder. Spil over backendens rodadresse og dens reserveklient forsvinder. Backendens værtskontrol, deltageradgang og pointberegning fortsætter. Arkivér eventuel demonstrationsværdi i Git-historikken frem for i den aktive applikation.

### R02 · To kontrakter til de samme quizfiltre

`createSession` læser både entals- og flertalsfelter, vælger mellem to serviceveje og accepterer fravalg af filtrene af hensyn til ældre kald. De gamle kald går gennem deres egen JPQL-forespørgsel med tilfældig rækkefølge. De nye går gennem balanceret udvælgelse. Den indbyggede klient og de manuelle eller automatiserede API-prøver bruger fortsat entalsformen. [QuizController.java](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L113), [StartQuizRequestDTO.java](../Quiz/src/main/java/bybjerrum/dto/StartQuizRequestDTO.java#L16), [QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L35), [QuestionDAO.java](../Quiz/src/main/java/bybjerrum/dao/QuestionDAO.java#L53), [script.js](../Quiz/src/main/resources/public/script.js#L69).

**Forslag og anbefaling. Forenkl** efter R01 og gennemgang af dokumenterede API-brugere. Med én listekontrakt kan controlleren opløse filtre én gang og bruge ét udvælgelsesforløb. Hvis gamle payloads skal overleve, kan controlleren midlertidigt oversætte dem til lister, men en overgang til balanceret udvælgelse kan ændre deres fordeling. Fuld udfasning giver **48–70 linjer** og en høj reduktion i kompleksitet. Bevar serverens kontrol af antal, kategori-id'er og tilstrækkeligt antal spørgsmål. Godkend en kontraktændring særskilt, da gamle payloads og deres hidtidige udvælgelse kan bortfalde.

### R03 · QA-02 rammer en reel fejl, men parseren har for bredt ansvar

Lobbyen genbruger afbrydelsesskærmen og lukker forbindelsen, når data er ubrugelige. Den adskiller først teksthændelser og overlader derefter præfiksopdeling, JSON-læsning, beskedtype og formvalidering til endnu en funktion. Derved opfattes enhver ukendt tekst, bortset fra de eksplicit ignorerede præfikser, som en fatal fejl. Den fælles spørgsmålsvalidering behandler blandt andet ukendt sværhedsgrad og tom tekst som lige så alvorligt som en manglende svarliste, selv om `QuestionScreen` allerede kan udelade et ukendt sværhedsmærke. [LobbyScreen.jsx, modtagelse](src/components/LobbyScreen.jsx#L70), [multiplayerData.js](src/components/multiplayerData.js#L9), [questionData.js](src/components/questionData.js#L11), [QuestionScreen.jsx](src/components/QuestionScreen.jsx#L11).

**Forslag og anbefaling. Forenkl** ved at skelne mellem kendte spilbeskeder, der skal kunne bruges, og ukendte kontrolbeskeder, som kan ignoreres. Bevar én fanget JSON-læsning, de nødvendige felter til at vise spørgsmål, svar-id'er og point, gyldig deadline og én vej til afbrydelse med lukning. Brug serveren til de egentlige domæneregler. **8–17 linjer**, middel kompleksitetsgevinst. En fremmed kontrolbesked afbryder fremover ikke en fungerende quiz. En ukendt besked, der erstatter en forventet progression, kan så først opdages ved almindeligt forbindelsestab eller en konkret fejl. En ukendt sværhedsgrad kan vises uden mærke. Ugyldig JSON i en kendt besked og manglende obligatoriske spildata skal fortsat håndteres synligt. Det er klientrobusthed. Serverens sikkerhedsgrænser har en selvstændig funktion.

### R04 · QA-01 er en lille og rimelig korrektion af navnepolitikken

React tæller tegn som kodepunkter og giver øjeblikkelig feedback. Serveren trimmer også allerede gemte navne ved sammenligning og afviser ens navne uanset store og små bogstaver. Værten og gæsten kan bruge et andet quiznavn, når det registrerede navn er for langt. Dobbeltkontrollen har et formål, og navnet bruges endda som nøgle i stillingen. Brugen af JavaScript `trim()` og Java-regex gør whitespace-reglen implicit i begge sprog. [quizSettings.js](src/components/quizSettings.js#L1), [JoinScreen.jsx](src/components/JoinScreen.jsx#L7), [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx#L56), [QuizService.java, navne](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L277), [QuizService.java, stilling](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L497).

**Forslag og anbefaling. Bevar** autoritativ længde- og dubletkontrol, det synlige alternativ for kontonavne og tolerancen for gamle gemte navne. En senere oprydning kan beskrive og teste samme whitespace-regel i begge klientgrænser. **0 linjer anbefalet fjernet**, lav kompleksitetsgevinst ved kosmetisk ændring. Fjernes kompatibiliteten, kan gamle, upræcist gemte navne igen ligne dubletter. Fjernes feedbacken i React, får normale brugere først svar efter et serverkald.

### R05 · QA-04 og QA-S1 løser samme optagelsesproblem

REST udsteder en kortlivet, rumbundet billet. Først når WebSocket godkendes, oprettes gæsten. Den afgørende kontrol og indsættelsen sker under samme rumlås som `START`. Det fjerner fantomspillere efter et afvist håndtryk og forhindrer, at to klienter begge tager sidste plads eller bliver optaget efter spilstart. REST-forhåndskontrollen giver et brugbart afslag inden klienten viser lobbyen. Det er derfor meningsfuldt at gentage fase-, navne- og kapacitetskontrollen under den egentlige optagelse. [QuizController.java](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L51), [QuizWebSocketController.java, billet](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L65), [QuizWebSocketController.java, godkendelse](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L126), [QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L268).

**Forslag og anbefaling. Bevar** totrinsoptagelsen, billetudløb og den fælles lås i version 1.0. En direkte WebSocket-tilslutning kan på sigt give én indgang, men kræver nye svarbeskeder, fejlvisning og ændringer i alle klienter. **0 linjer anbefalet fjernet** i dette trin. Kompleksiteten er middel og proportional med fejlen. Slås de to kontroller sammen ved kun at stole på forhåndskontrollen, genindføres løbet om pladsen og omgåelse af optagelsesreglerne.

### R06 · QA-S4 har en mere avanceret mekanisme end resten af serveren

Javalin sender native ping. Koden aflæser indgående rammer via Jettys interne WebSocket-typer, gemmer den forrige tæller og planlægger et separat tjek pr. forbindelse på den samme executor som runderne. Det er et reelt vedligeholdelsespunkt omkring Jetty-versioner og aflysning. Native ping alene leverer den ønskede automatiske aktivitet, mens tjekket af læsesiden er det, der kan opdage fraværet af svar. Den historiske QA-prøve reproducerede problemet på pointtavlen og bekræftede, at 30 sekunders stilhed under feedback fortsat virker. [QuizWebSocketController.java, ping](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L198), [QuizWebSocketController.java, aflysning](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L110), [MULTIPLAYER-QA.md, QA-S4](MULTIPLAYER-QA.md#qa-s4--middel--rettet--ukendt-tilstand-ved-et-netværksbrud-uden-websocket-lukning), [Javalins versionsbundne kildekode](https://raw.githubusercontent.com/javalin/javalin/javalin-parent-6.7.0/javalin/src/main/java/io/javalin/websocket/WsContext.kt#L47).

**Forslag og anbefaling. Bevar** funktionen i den lille eksisterende metode, og brug regressionen med et tavst TCP-forløb ved ændring af WebSocket-biblioteket. **0 linjer anbefalet fjernet**. At erstatte den med almindelig idle-timeout har en høj reduktion i mekanisk kompleksitet, men indebærer enten afbrydelse af rask inaktivitet eller ubestemt venten ved tavst tab. En JavaScript-heartbeat hos hver klient øger både kode og afhængighed af browserens timere. Denne robusthed understøtter et direkte krav om, at andre deltagere kan komme videre.

### R07 · QA-S2 genbruger afgang, men gør sættet til både data og lås mere synligt

Et tomt, afsluttet rum fjernes. Samtidig auth kan allerede vente på det gamle forbindelsessæt, så identiteten kontrolleres under låsen. Et afvist forsøg på et afsluttet rum kan kort genoprette en tom post, hvilket kræver den afsluttende kontrol. Spørgsmålstimeren fastholder det sæt, den blev oprettet med. At fjerne identitetstjekket kan lade en forbindelse registrere sig i et sæt uden registerpost. [QuizWebSocketController.java, godkendelse](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L149), [QuizWebSocketController.java, afgang](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L286), [QuizWebSocketController.java, timer](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L366), [MULTIPLAYER-QA.md, QA-S2](MULTIPLAYER-QA.md#qa-s2--lav--rettet--afsluttede-rum-efterlader-poster-i-serverens-rumregister).

**Forslag og anbefaling. Bevar** den eksisterende oprydning. **0 linjer anbefalet fjernet** nu. At acceptere et voksende register indtil genstart kunne være en rimelig bevidst begrænsning før rettelsen, fordi den almindelige runde fortsatte. En tilbagerulning her fjerner dokumenteret oprydning og sparer kun 19 nettolinjer. Hvis rumansvaret senere samles som i R08, bør samme ændring gøre det tydeligt, hvilken instans der ejer låsen og timers. Quizdata i databasen skal bevares.

### R08 · Multiplayer-serveren har splittet den flygtige rumtilstand

Fire registre for forbindelser, spørgsmålstimer, nedtælling og pointtavle repræsenterer det samme rum. Databasefasen er allerede `QUESTION` under nedtællingen, og `RESULT` dækker både feedback og pointtavle. Derfor kræver et enkelt `NEXT` både opslag i databasen og opslag i samtidige registre. `nextMultiplayerQuestion` kontrollerer værtsrettighed og resultatfase igen efter controllerens kontrol. Tidspunktet for modtagelse måles før låsen, hvilket til gengæld er korrekt for hastighedsbonus, fordi ventetid på låsen ikke skal tælle. [QuizWebSocketController.java, registre](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L45), [QuizWebSocketController.java, kommando og progression](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L213), [QuizService.java, start og fase](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L341), [QuizService.java, resultat og næste spørgsmål](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L517).

**Forslag og anbefaling. Forenkl** som et senere, afgrænset skridt. Saml forbindelser og de tre flygtige værdier i én lille ruminstans med samme lås. Saml progressionens to serverkontroller i ét kald med et tydeligt resultat. Lad den gemte quiz stadig eje spørgsmål, deltagere og point. **0–25 linjer**, høj gevinst i lokalt overblik og mulig midlertidig vækst. Bevar låsning, udløb, faseskift, svarfrist og klientprotokol i første omgang. Den nye struktur er kun værd at indføre, hvis de eksisterende race- og oprydningstests kan køres med samme forventninger. Ingen sjældne fejlscenarier foreslås fjernet her.

### R09 · Multiplayer-frontend bør gemme den aktive visning samlet

`LobbyScreen` har 13 selvstændige `useState`-kald. Et nyt spørgsmål kræver flere samordnede nulstillinger, mens rækkefølgen af render-betingelser afgør, om en pointtavle eller slutstilling vinder over det gamle spørgsmål. `question`, `questionTiming`, `selectedAnswerId`, `answerRegistered` og `correctAnswerId` tilhører samme runde. Samtidig er effekten både transport, modtager, lukkehåndtering og delvist brugerflow. [LobbyScreen.jsx, tilstand](src/components/LobbyScreen.jsx#L13), [LobbyScreen.jsx, ny runde](src/components/LobbyScreen.jsx#L112), [LobbyScreen.jsx, valg af visning](src/components/LobbyScreen.jsx#L187).

**Forslag og anbefaling. Forenkl** med en lille `round`-værdi og en eksplicit `screen` eller tilsvarende samlet aktiv visning. En ny runde erstatter den gamle samlet. Behold WebSocket og afventende afgang som refs, og udled visningsværdier under render. Almindelig `useState` og navngivne hændelsesfunktioner rækker. **10–22 linjer**, høj gevinst fordi én overgang kan læses ét sted. Bevar slutstillingen ved normal transportlukning og feedbackens svarmarkering. Ingen kendte fejlscenarier behøver at falde bort.

### R10 · Deltagerlisten har både et push-signal og et efterfølgende pull

Socketen sender `PARTICIPANTS_UPDATED`, hvorefter React henter listen med REST og kasserer forældede svar med et løbenummer. Backenden kender allerede de åbne forbindelser og holder en rumlås omkring de afgørende ændringer. Den indbyggede klient henter også listen, men uden kontrol af rækkefølgen. [LobbyScreen.jsx, hentning og hændelse](src/components/LobbyScreen.jsx#L34), [QuizWebSocketController.java, udsendelse](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L185), [QuizService.java, deltagerliste](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L322), [script.js, deltagerliste](../Quiz/src/main/resources/public/script.js#L145).

**Forslag og anbefaling. Forenkl** kun som aftalt protokolændring efter R01. Send den serverordnede liste i den eksisterende åbne forbindelse ved klar og ved medlemsændringer. Genbrug samme listeberegning, og behold det dokumenterede REST-endpoint, hvis det stadig bruges. **5–22 linjer netto** og høj gevinst i færre steder at fejlsøge. Flere overlappende REST-svar forsvinder fra den normale visning. Send udelukkende listen til godkendte deltagere, og bevar serverens kontrol af, hvor mange der kan starte quizzen.

### R11 · Bekræftet afgang bærer mere protokol, end brugerfladen behøver i den normale situation

En multiplayer-afgang sendes som `LEAVE`. React holder et promise med timeout og venter på `QUIZ_LEFT` eller `LEAVE_FAILED`. Knappen og dialogen har derfor særskilt ventetilstand. En fysisk socketlukning går allerede igennem den samme afgangsregel, og den indbyggede klient bruger netop lukning. Kvitteringen har en reel egenskab. Ved fejl i backend bliver spilleren på siden og kan forsøge igen. [LobbyScreen.jsx, afgang](src/components/LobbyScreen.jsx#L141), [LeaveQuizButton.jsx](src/components/LeaveQuizButton.jsx#L23), [QuizWebSocketController.java, afgang](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L286), [script.js, genstart](../Quiz/src/main/resources/public/script.js#L494).

**Forslag og anbefaling. Bevar** i den første refaktorrunde. **0 linjer i grundplanen.** En godkendt ændring til bekræftelsesdialog, luk socket og gå til forsiden kan spare **38–65 linjer** og fjerne en hel klientsideventetilstand. Spilleren vil så forlade siden, før en fejl ved lagring af afgang kan vises, og de andre kan måtte vente på, at serveren observerer lukning. Værtsafgang ændrer stadig spillet for alle. Gør konsekvensen til et eksplicit produktvalg frem for at skjule den i en kodeoprydning.

### R12 · Singleplayer spørger om fuld status for hver overgang

Når et svar accepteres, flytter serveren allerede quizindekset. Ved **Næste spørgsmål** henter React status og dernæst næste spørgsmål. Status beregner maksimumpoint fra alle quizspørgsmål, og `getById` læser endda spørgsmål og initialiserer deres svar. React gemmer også et sæt af spørgsmålsnumre for at kunne vise antallet af rigtige, selv om svarflowet allerede låser en accepteret besvarelse. URL-markøren er derimod den konkrete måde, siden husker, at en quiz blev forladt eller genindlæst. [QuizFlow.jsx, svar og fortsæt](src/components/QuizFlow.jsx#L156), [QuizFlow.jsx, URL-markør](src/components/QuizFlow.jsx#L31), [singleplayerData.js](src/components/singleplayerData.js#L30), [QuizService.java, svar og status](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L164), [QuizSessionDAO.java](../Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java#L24).

**Forslag og anbefaling. Forenkl** ved at lade svarkvitteringen levere det autoritative fremdriftstal og oplysning om sidste spørgsmål. Hent næste spørgsmål direkte, og hent fuld status til slutresultatet. Brug en tæller for korrekte svar, når overgangen er samordnet og hvert accepteret svar tælles én gang. Lad backend styre indeks og point, og behold URL-markør, bekræftelse og det synlige afbrydelsesforløb. **15–32 linjer** på tværs af klient og server, middel til høj gevinst og ét færre REST-kald pr. almindelig overgang. En fejlagtig divergent serverstatus opdages senere, medmindre svarkvitteringen kontrolleres. API-ændringen skal godkendes og omfatte klienterne.

### R13 · Singleplayer-fejl har flere forsvarslag og ét hul i svarflowet

Læsning af spørgsmål og status deler timeout-koden. Svar-POST har sin egen tilsvarende timer og fire svarkategorier. Ugyldig JSON fra en vellykket svar-POST bliver kastet videre, og `submitAnswer` har kun `try/finally`, så den konkrete asynkrone fejl når ikke afbrydelsesskærmen. Den lokale React Error Boundary beskytter kun render af spørgsmålsskærmen. Den fanger ikke dette asynkrone kald. [singleplayerData.js](src/components/singleplayerData.js#L6), [singleplayerAnswer.js](src/components/singleplayerAnswer.js#L5), [QuizFlow.jsx](src/components/QuizFlow.jsx#L156), [QuestionErrorBoundary.jsx](src/components/QuestionErrorBoundary.jsx#L4), [React om Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary).

**Forslag og anbefaling. Forenkl** ved at bruge samme afgrænsede timeout- og JSON-håndtering begge steder. Lad en afvist besvarelse, der med sikkerhed ikke blev gemt, låse knapperne op igen. Afbryd ved tvetydig leverance eller ulæselig kvittering, og send ikke automatisk samme svar igen. Når datafejl håndteres ved grænsen, kan den lokale Error Boundary fjernes som en bevidst begrænsning. **22–35 linjer** ved at samle kodestien og fjerne den lokale boundary. Et senere programmeringsproblem i selve spørgsmålets render får ikke længere en særskilt returknap, hvilket bør accepteres eksplicit. Behold fejlbeskeden for almindelige HTTP-, JSON- og netværksfejl.

### R14 · To kontoskærme er næsten ens, og Test JWT er et udviklerværktøj

Login og registrering har hver 42 linjer med samme to felter, kontrolleret input, submit og fejltekst. `AccountScreen` har allerede tilstanden for hvilken formular, der vises. Både quizopsætning og deltagelse viser knappen **Test JWT**, som kalder al den samme kode i `QuizFlow` og skriver svaret i konsollen. Den registrerede spillers quizflow bruger visningsnavnet, og quizadgangen beskyttes af et andet token. `/auth/me` bruges også i dokumentationen og kan beholdes som et administrativt API-tjek. [LoginScreen.jsx](src/components/LoginScreen.jsx#L4), [RegisterScreen.jsx](src/components/RegisterScreen.jsx#L4), [AccountScreen.jsx](src/components/AccountScreen.jsx#L19), [QuizFlow.jsx](src/components/QuizFlow.jsx#L45), [JoinScreen.jsx](src/components/JoinScreen.jsx#L54), [QuizConfiguration.jsx](src/components/QuizConfiguration.jsx#L150).

**Forslag og anbefaling. Forenkl** med én kontotilpasset formular, som får overskrift, indsendehandling og knaptekst fra `AccountScreen`. Fjern debugknapperne og deres klientkode. Behold login, registrering, log af og den danske fejlbesked. **45–60 linjer**, høj gevinst for en tidlig, lavrisiko-refaktorering. En indlogget quizspiller kan derefter ikke længere teste sit token fra en knap i spillet. Den eksisterende serverautorisation består.

### R15 · Opsætningsguiden har en god kerne med lidt mere kontrol end nødvendigt

Det delte `Options`-fieldset bruges fem steder og giver både radio- og afkrydsningsfelter. De fire trin skal huske valg, så samlet `settings` er rimelig. Kategorihentningen har samtidig `categories`, `categoryError` og `categoryRequest`, hvor sidstnævnte alene får en effekt til at køre igen. For hvert klik kontrolleres alle tidligere trin igen, selv om deres indstillinger stadig holdes i formularen. Fokus ved trinskift og låsning under oprettelse har direkte brugerfunktion. [QuizConfiguration.jsx, felter](src/components/QuizConfiguration.jsx#L20), [QuizConfiguration.jsx, validering](src/components/QuizConfiguration.jsx#L41), [QuizConfiguration.jsx, kategorier og fokus](src/components/QuizConfiguration.jsx#L72), [QuizConfiguration.jsx, Prøv igen](src/components/QuizConfiguration.jsx#L188).

**Forslag og anbefaling. Forenkl** med én kategoriindlæsningstilstand, et direkte og navngivet forsøg ved **Prøv igen**, og én klar skelnen mellem kontrol af det aktuelle trin og slutkontrol. Bevar annullering eller tilsvarende beskyttelse af en afsluttet indlæsning. **7–16 linjer**, middel gevinst. Der er fortsat en genvej ved almindelig netværksfejl og fuld validering ved oprettelse. Brug native felter og knapper, og udvid først `Options`, hvis flere eksisterende kald har samme behov.

### R16 · Spørgsmål og timer har små rester af gamle formater

`QuestionScreen` prøver først det autoritative `correctAnswerId`, derefter valgt id og til sidst tekstsammenligning. Begge aktuelle produktionsforløb leverer id. Den indbyggede klient bruger fortsat særskilt feedbacktekst, hvilket er et andet ansvar. Timeren har både en første værdi og en løbende værdi, fordi CSS skal starte sin animation på det korrekte sted. Resultatets delte placeringer og de seks singleplayerillustrationer er læsbare og repræsenterer synligt indhold. [QuestionScreen.jsx](src/components/QuestionScreen.jsx#L8), [QuizAnswerResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizAnswerResponseDTO.java#L8), [LobbyScreen.jsx, feedback-id](src/components/LobbyScreen.jsx#L112), [QuestionTimer.jsx](src/components/QuestionTimer.jsx#L4), [MultiplayerLeaderboard.jsx](src/components/MultiplayerLeaderboard.jsx#L7), [singleplayerResults.js](src/components/singleplayerResults.js#L8).

**Forslag og anbefaling. Forenkl** ved at gøre feedback-id obligatorisk i React-kontrakten og udtrække ventetilstand fra én rundetilstand som i R09. **2–6 linjer** særskilt for bortfald af tekstfallback, lav men konkret gevinst. En ældre feedbackbesked uden id kan ikke længere markere en knap via ens svartekst. Bevar layoutstabilitet, delt placering, CSS-tidsbjælken og den serverstyrede deadline. En visuel timer kan kun præsentere tid.

### R17 · Ubrugt styling og skabelonfiler kan fjernes først

`App.css` indeholder Vite-skabelonens tæller, præsentation og linkblok. Søgning i de aktive import- og indgangsfiler fandt ingen import af den. `.stats`, `.stats dt`, `.stats dd` og `.stats > div` står tilbage i `Screen.module.css`; `.players > li` deler en del af blokken og bruges fortsat. `react.svg`, de to `vite.svg`-filer, `icons.svg` og `hero.png` har ingen fundne aktive kildehenvisninger. Det rigtige forsidebillede og favicon er koblet ind. [App.css](src/App.css#L1), [main.jsx](src/main.jsx#L1), [Screen.module.css](src/components/Screen.module.css#L215), [HomePage.jsx](src/pages/HomePage.jsx#L1), [index.html](index.html#L1).

**Forslag og anbefaling. Fjern** de bekræftet ubrugte regler og skabelonfiler, og behold de delte regler for spillerlisten. **203–212 linjer**, lav risiko og moderat gevinst i søgning og læsning. Illustrationer og ikoner giver ingen linjebesparelse i denne optælling. Tjek direkte brug af offentlige filadresser, før de slettes. Der er ingen kendt spil- eller sikkerhedsfunktion i de døde CSS-regler.

### R18 · Den fælles layoutkaskade gør små visuelle ændringer uforudsigelige

`.screen-area` tegner den fælles ramme. Flere CSS-moduler ændrer dens rækker og variable gennem `:has()`, og opsætningsguiden justerer placering efter enkelte trin. Spørgsmålsskærmen fordeler ekstra højde på fem gridrækker. Denne kobling gør en normal visuel justering vanskeligere at forklare, selv om alle regler har en visuel hensigt. [index.css, fælles ramme](src/index.css#L45), [QuizConfiguration.module.css](src/components/QuizConfiguration.module.css#L1), [QuestionProgress.module.css](src/components/QuestionProgress.module.css#L1), [Screen.module.css, rækker](src/components/Screen.module.css#L51).

**Forslag og anbefaling. Forenkl** kun ved en egentlig visuel oprydning. Giv skærmen selv et almindeligt grid med fælles afstande, og hold lokale ændringer tæt på skærmen. **0–20 linjer** ud over R17. Gevinsten er lokal forståelighed. Små skærme, fokus, feedbackens stabile placering, lange svar og kontrast er konkrete krav, som skal bevares i en browserprøve. At ensrette alt ved at fjerne layouttilpasninger ville bytte fungerende mobilvisning for færre linjer.

### R19 · Java har en reel providergrænse og en kunstig fremtidsklasse

`AiQuestionProvider` returnerer `null` fra den eneste metode og har ingen fundne kald. `CategoryDAO.getByID` og `TokenService.validateToken` har heller ingen fundne kald. `QuestionProvider` bruges derimod i integrationstestene til at erstatte OpenTDB og er derfor en nyttig, lille grænse. `GET /questions` og `GET /auth/me` har dokumenterede brugere, også selv om React-spillet ikke behøver at kalde dem. [AiQuestionProvider.java](../Quiz/src/main/java/bybjerrum/provider/AiQuestionProvider.java#L7), [CategoryDAO.java](../Quiz/src/main/java/bybjerrum/dao/CategoryDAO.java#L23), [TokenService.java](../Quiz/src/main/java/bybjerrum/security/TokenService.java#L42), [QuestionProvider.java](../Quiz/src/main/java/bybjerrum/provider/QuestionProvider.java#L6), [backendens API-dokumentation](../Quiz/README.md#api-documentation).

**Forslag og anbefaling. Fjern** stubbens fil og de to ubrugte metoder, cirka **24 linjer**. Bevar providergrænsen, importens administratoradgang og dokumenterede API'er. Lav risiko og lille, sikker reduktion i læsestøj. Den fremtidige AI-integration kan designes, når den har et reelt input og output.

### R20 · Bevar transaktionsgrænsen, men læs quizdata én gang pr. handling

`submitAnswer` laver et tokenopslag og validerer quiztype, før DAO'en låser quizrækken. Derefter finder den deltagelsen for sessionen og kontrollerer token og quiztype igen. `getCurrentQuestion` og `getQuizStatus` kombinerer tilsvarende et tidligt opslag med en komplet sessionslæsning. `QuizSessionDAO.getById` initialiserer alle svar for at kunne bruge entiteter efter lukning af EntityManager. Samtidig gemmer multiplayer point for hver deltager i separate transaktioner, før resultatfasen gemmes. Et afbrudt rundturskald til databasen kan efterlade nogle point gemt og fasen uændret. [QuizService.java, submit](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L146), [ContestantQuizSessionDAO.java, lås](../Quiz/src/main/java/bybjerrum/dao/ContestantQuizSessionDAO.java#L50), [QuizSessionDAO.java, find](../Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java#L24), [QuizService.java, point og fase](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L466).

**Forslag og anbefaling. Forenkl** de dokumenterede ekstra opslag og hold autorisationen tæt på de faktiske data. I POST-forløbet er en læsning før låsen stadig en nyttig afvisning af ugyldig adgang. Hvis den fjernes, skal den låste forespørgsel begrænses til den deltagelse, som token og session matcher, så uvedkommende kald ikke låser andres quizrækker. Bevar den autoritative kontrol inde i transaktionen. Overvej separat et samlet commit for rundens point og fase, hvis holdet vil garantere konsistens ved delvise databasefejl. **6–14 linjer** fra målrettet dubletreduktion, eksklusive transaktionsomlægning og R12. En generisk DAO er unødvendig. Sikkerheds- og konsistensgevinsten vejer højere end et lavere linjetal.

### R21 · Præcis balancering er den sværeste algoritme at forklare

`QuestionSelection.balanced` bygger en graf med kapaciteter og marginale omkostninger. Omvendte kanter gør det muligt at flytte tidligere valg, så fordelingen samlet set bliver jævnere på tværs af både kategorier og sværhedsgrader. Det er betydeligt mere avanceret end de andre spilregler. En grådig løsning kan f.eks. vælge A/let først i puljen A/let, A/svær og B/let og dermed ikke nå den fordeling, der opnås med A/svær og B/let. [QuestionSelection.java, valg](../Quiz/src/main/java/bybjerrum/service/QuestionSelection.java#L31), [QuestionSelection.java, sti og omfordeling](../Quiz/src/main/java/bybjerrum/service/QuestionSelection.java#L86), [PROJECT.md, Question selection](PROJECT.md#6-question-selection).

**Forslag og anbefaling. Bevar** det nuværende isolerede algoritmevalg under det vedtagne krav om at fordele så ligeligt som muligt. **0 linjer i grundplanen.** Hvis holdet vil godkende *tilstræbt* frem for globalt afbalanceret fordeling, kan en enkel løkke tage et tilfældigt spørgsmål blandt de mindst repræsenterede kombinationer og få en besparelse på **45–70 linjer**. Skæve puljer kan så give mindre balancerede quizzer. Unikke spørgsmål og blandet rækkefølge skal fortsat garanteres. Gevinsten ved en alternativ algoritme er meget høj i forklarbarhed, og funktionsafvigelsen kræver godkendelse.

### R22 · Routing og testkonfiguration kan gøres mere ensartet uden et nyt lag

Ruterne bruger to mønstre. Kategori og spørgsmål registreres direkte, mens quiz og konti bruger `EndpointGroup`. `QuizController` får desuden WebSocket-controlleren via en setter efter konstruktion. `HibernateConfig` skifter en global boolesk testtilstand rundt om ét metodekald for at vælge testdatabasen. Testene har et reelt behov for særskilt konfiguration. [QuizRoutes.java](../Quiz/src/main/java/bybjerrum/routes/QuizRoutes.java#L8), [CategoryRoutes.java](../Quiz/src/main/java/bybjerrum/routes/CategoryRoutes.java#L8), [QuizController.java](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L21), [ApplicationConfig.java](../Quiz/src/main/java/bybjerrum/config/ApplicationConfig.java#L167), [HibernateConfig.java](../Quiz/src/main/java/bybjerrum/config/HibernateConfig.java#L19).

**Forslag og anbefaling. Forenkl** med almindelig constructor-injektion og én rutestil ved næste relevante ændring. Vælg testens databasekonfiguration direkte, og behold samme fælles factory-metode. **5–15 applikationslinjer** og **6–14 linjer i eksekverbar konfiguration**, lav til middel gevinst. Bevar eksplicit adskillelse mellem lokal, test og drift samt importens administratorbeskyttelse. Ingen grund til en generisk route-builder eller et ekstra repository-lag.

### R23 · Rundens lagrede tilstand indeholder dubletter, der kræver datakendskab

`QuizSession` har både `finished` og `phase`. I multiplayer sætter afslutning begge. I singleplayer sættes `finished`, mens standardfasen er `LOBBY`. Deltagelsen har både `answeredCurrentQuestion` og `selectedAnswerId`, som sættes og nulstilles sammen i de nuværende multiplayerovergange. De lagrede felter kan derfor drive fra hinanden, men de kan også afspejle historiske rækker. [QuizSession.java](../Quiz/src/main/java/bybjerrum/entity/QuizSession.java#L28), [ContestantQuizSession.java](../Quiz/src/main/java/bybjerrum/entity/ContestantQuizSession.java#L24), [QuizService.java, singleplayerafslutning](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L188), [QuizService.java, nulstilling og afslutning](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L533).

**Forslag og anbefaling. Bevar** den lagrede struktur i den første runde. Under en særskilt datamodelændring kan indgange dele én meningsfuld sluttilstand, og et modtaget multiplayer-svar kan vurderes ud fra det gemte id, når kompatibiliteten er verificeret. **0 linjer i grundplanen** og højst **8–18** ved senere omlægning, hvortil migration og test kommer. Ældre quizzer og point skal fortsat kunne læses korrekt. Gevinsten retfærdiggør ikke en migration som første forenkling.

### R24 · Rumkoden er en reel driftsgrænse, selv når hukommelsen ryddes

`generateRoomCode` prøver tilfældige firecifrede koder, indtil databasen siger, at en er ledig. Den unikke kolonne gælder også afsluttede rum, og opslaget tæller alle poster. Det kan derfor tage flere forsøg over tid og fortsætte uden ende, når de 10.000 mulige koder er optaget. To oprettelser kan også vælge samme ledige kode mellem opslag og gemning. Databasens unikke regel beskytter lagringen i det tilfælde. [QuizService.java, kodegenerering](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L241), [QuizSessionDAO.java, opslag](../Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java#L60), [QuizSession.java, unik kolonne](../Quiz/src/main/java/bybjerrum/entity/QuizSession.java#L38).

**Forslag og anbefaling. Forenkl** driftsreglen ved et afgrænset antal forsøg og tydelig fejl. Tag separat stilling til længere koder eller en aktiv-kodepolitik, hvis belastningen en dag kræver det. **0 linjer sparet** og sandsynlig lille vækst for første rettelse. Sjælden kodekollision kan i version 1.0 resultere i besked om at prøve igen. Bevar entydig deltagelse og databashistorik, og undgå at behandle rumkoden som erstatning for deltagerens token.

### R25 · Sikkerhed og specifikation skal afklares før yderligere forenkling

`PROJECT.md` beskriver e-mail, adgangskode og visningsnavn. Den aktuelle konto har kun brugernavn og adgangskode, og React bruger brugernavnet som visningsnavn. `/auth/me` returnerer id fra det verificerede token, mens importkontrollen også slår den aktuelle rolle op. Koden viser BCrypt, tokenudløb og kontrol af session, vært og admin. Selve login- og registreringskoden viser ingen begrænsning af loginforsøg eller eksplicit håndtering af BCrypts inputgrænse. Driftens infrastruktur er uden for denne kodegennemgang. [PROJECT.md, User accounts](PROJECT.md#4-user-accounts), [User.java](../Quiz/src/main/java/bybjerrum/entity/User.java#L19), [SecurityController.java](../Quiz/src/main/java/bybjerrum/controller/SecurityController.java#L23), [TokenService.java](../Quiz/src/main/java/bybjerrum/security/TokenService.java#L30), [ApplicationConfig.java, importkontrol](../Quiz/src/main/java/bybjerrum/config/ApplicationConfig.java#L140), [OWASP om loginbegrænsning](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling), [OWASP om BCrypt-input](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#input-limits-of-bcrypt).

**Forslag og anbefaling. Bevar** serverens adgangskontrol, passwordhashing, udløbstjek, parametre i DB-forespørgsler og DTO'er, der udelader korrekt svar før feedback. Verificér loginbegrænsning ved offentlig drift og håndtér passwordlængde i forhold til den faktiske BCrypt-implementering og eksisterende konti. Gør e-mail kontra brugernavn til en særskilt beslutning. **0 linjer sparet** i dette fund. Sikkerhedsoprydning kan tilføje få linjer. Ændringer i kontoidentitet, adgangskontrol eller persistente credentials kræver egen afgrænsning.

### R26 · Indgangen til en quiz gentager transportkode og har tre slags fejlvisning

`QuizFlow` opretter singleplayer, opretter rum og tilslutter en gæst. Alle tre starter med at nulstille en fejl og sende JSON. Singleplayer læser altid JSON, rumoprettelse undersøger svarets medietype, og optagelse bruger rå tekst ved afslag. Opsætningsguiden deaktiverer knappen under oprettelse. Deltagerformularen mangler en tilsvarende ventetilstand, så gentagne klik kan udstede flere midlertidige billetter og give konkurrerende svar i klienten. Billetmodellen beskytter selve registreringen på serveren. [QuizFlow.jsx, oprettelse](src/components/QuizFlow.jsx#L60), [QuizFlow.jsx, deltagelse](src/components/QuizFlow.jsx#L121), [QuizConfiguration.jsx, submit](src/components/QuizConfiguration.jsx#L108), [JoinScreen.jsx, submit](src/components/JoinScreen.jsx#L14).

**Forslag og anbefaling. Forenkl** de tre kald med én lille, konkret funktion til opstartens JSON-kald og én vej fra kendte serverafslag til brugertekst. Brug en synlig indsendelsestilstand, også ved deltagelse. **8–20 linjer** netto og middel gevinst. Der er fortsat forskellige succesdata for spil og rum. Et normalt afslag skal vises i formularen, og et fejlslagent håndtryk skal fortsat håndteres af WebSocket-forløbet. Serverens medlemskontrol består. Undgå en generel API-klient, så længe behovet kun er disse nært beslægtede kald. Dette er et alternativt optimeringsmål til første batch, og det tælles ikke oven i grundskønnet.

### R27 · Afbrudt singleplayer har en bevidst grænse mellem browser og database

Browserens URL-markør understøtter afbrydelsesvisningen, og navigation rydder React-tilstanden. Der findes ingen singleplayer-kommando til at afslutte den gemte session ved navigation. Dermed kan databaseposten stå åben. Det er allerede dokumenteret som M4, og den almindelige brugerflade har ingen genoptagelse. At tilføje serveroprydning ved alle browserlukninger ville kræve en udløbs- eller slutregel og håndtering af helt eller delvist leverede kald. [QuizFlow.jsx, markør](src/components/QuizFlow.jsx#L31), [QuizFlow.jsx, afgang](src/components/QuizFlow.jsx#L219), [QuizRoutes.java](../Quiz/src/main/java/bybjerrum/routes/QuizRoutes.java#L12), [SINGLEPLAYER-QA.md, M4](SINGLEPLAYER-QA.md#oprindelige-fejl-og-robusthed).

**Forslag og anbefaling. Bevar** den aftalte, enkle brugeradfærd i version 1.0, og behold M4 som en kendt begrænsning. **0 linjer sparet.** Afbrudte poster kan fortsat eksistere i databasen. URL-markøren er brugerfeedback og ikke serverautorisation. Hvis projektets krav senere bliver, at en afbrudt session skal være lukket på serveren, skal udløb eller afslutning besluttes, uden at historiske resultater slettes.

### De rapporterede 155 QA-linjer

| Rettelse | Hvad der kan efterprøves i arbejdsmapperne | Vurdering |
|---|---|---|
| QA-01 | Navnekontrol og kontonavnsfallback ligger i commits sammen med pointmodel og andre UI-ændringer. | Bevar reglen. Den beskytter genkendelige navne og entydige pointnøgler. Se R04. |
| QA-02 | **+46** nettolinjer i frontend sammenlignet med `2c537f3`. De to nye filer er medregnet. | Bevar den synlige afbrydelse og oprydning. Mindsk antallet af detaljer, parseren tager stilling til. Se R03. |
| QA-04 og QA-S1 | Billet og atomisk optagelse ligger i backendcommitten `4340155` sammen med anden multiplayerkode. | Bevar. Her er den ekstra kompleksitet knyttet til rigtige lobbyfejl. Se R05. |
| QA-S4 | **+17** nettolinjer i opgørelsen fra rettelsen. | Bevar funktionen og anerkend Jetty-koblingen som en vedligeholdelsesomkostning. Se R06. |
| QA-S2 | **+19** nettolinjer i opgørelsen fra rettelsen. | Bevar. Den rene oprydning er kort, og den tidskrævende del er at bevare fælles lås ved samtidighed. Se R07. |

De tre særskilt opgjorte rettelser forklarer **82 af de rapporterede 155 linjer**. Backendcontrollerens aktuelle differens til `4340155` er **+36**, som stemmer med QA-S4 og QA-S2 tilsammen. De resterende **73** kan ikke tilskrives de enkelte ældre QA-fund ud fra de blandede commits alene. Den lokale ændring på én linje i `User.java` er en fjernet ubrugt import og er med i det aktuelle filregnskab. Tallene siger derfor mest om, hvor rettelserne voksede. De påviser ingen bestemt mængde overengineering i sig selv.

## 3. Samlet vurdering

**Største unødvendige kompleksitet.** Den indbyggede browserklient og den gamle filterkontrakt koster dobbelt ved næsten enhver ændring af gameplay. I den kode, der skal være tilbage, er det mest krævende område overgangen mellem WebSocket, databasefase og React-visning. Rummets lås og serverautoriteten er værdifulde. De mange steder, hvor samme runde beskrives, gør koden vanskelig at følge.

**Realistisk reduktion.** Med begge klienter og deres eksisterende API'er er cirka **300–400 linjer** eller **4,5–6 %** i rækkevidde. Det skøn bygger på ubrugt CSS, tre ubrugte Java-elementer, kontoskærme, en smallere WebSocket-parser, mere samlet rundetilstand, opsætningsflow, singleplayer-fejl og målrettet oprydning i andre dubletter. Det øvre skøn forudsætter accept af de beskrevne mindre robusthedstab, særligt den lokale render-boundary. Overlappende estimater tælles kun én gang. Første batch kan nøjes med de tydeligt sikre kandidater og stadig fjerne cirka 270–300 linjer.

Hvis den indbyggede klient og dens gamle filterkontrakt kan udfases, er cirka **1.130–1.250 linjer** eller **17–19 %** samlet realistisk. Besparelsen fra en anden balanceringsalgoritme, ændret afgangsprotokol, omskrevet layout og ændrede datamodeller ligger uden for de skøn. En opdeling af `QuizFlow` i en fælles indgang og et singleplayerforløb kan gøre filerne lettere at forklare, også hvis den samlede længde vokser en smule.

**Funktioner der fortjener deres plads.** Bevar BCrypt, tokenudløb, rettighedstjek, autoritativ servervalidering, beskyttelse af svar før feedback, den fælles optagelses- og progressionslås og konsistent pointtildeling. Bevar fælles nedtælling, tidsfrist, pointmodel og reglerne ved afgang. De tilhører spillets kerne. Bevar også den enkle providergrænse, genbrug af spørgsmålsvisning, feedback og afbrydelsesskærm, de aftalte niveauer og tilgængelig fokus- og formularadfærd.

### Foreslået rækkefølge

1. **Afklar sikkerhed og produktomfang.** Verificér den offentlige kontoadgang, beslut hvilken klient der skal bruges til eksamen og drift, og afklar brugernavn kontra e-mail. Registrér evt. brugere af de gamle filterfelter og den indbyggede klient.
2. **Fjern sikkert dødt arbejde.** Tag R17, R19 og den klientrettede del af R14. Det giver en synlig reduktion og en enklere demonstration med det samme.
3. **Gør React-forløbene lettere at læse.** Tag R03, R09 og den konkrete async-fejl i R13. Gå derefter til R15 og R16. Brug de eksisterende regressioner til at fastholde ugyldig JSON, svarlås, layout og navigation.
4. **Udfas den ekstra klient og gamle filtre, hvis godkendt.** Tag R01 før R02. Kør de samme single- og multiplayerforløb i React, og opdatér de manuelle API-eksempler, der anvender de gamle felter.
5. **Forenkl server og API ved konkrete overgange.** Prioritér R12 og R20. Gå kun videre med R08 eller R10, hvis gevinsten stadig er tydelig efter de første ændringer. Planlæg afgangskvittering, datamodel og spørgsmålsalgoritme som separate beslutninger med egne acceptkriterier.

## 4. Filregnskab

Kolonnen **Ansvar** viser filens primære ansvar. Eksekverbar konfiguration, test, dokumentation og øvrige filer vises efter applikationstabellerne.

### Frontendens applikationskode

| Ansvar | Fil | Linjer |
|---|---|---:|
| Opstart og routing | [index.html](index.html) | 13 |
| Opstart og routing | [src/App.jsx](src/App.jsx) | 46 |
| Opstart og routing | [src/main.jsx](src/main.jsx) | 15 |
| Forside, konti og deltagelse | [src/components/AccountScreen.jsx](src/components/AccountScreen.jsx) | 53 |
| Forside, konti og deltagelse | [src/components/JoinScreen.jsx](src/components/JoinScreen.jsx) | 66 |
| Forside, konti og deltagelse | [src/components/LoginScreen.jsx](src/components/LoginScreen.jsx) | 42 |
| Forside, konti og deltagelse | [src/components/RegisterScreen.jsx](src/components/RegisterScreen.jsx) | 42 |
| Forside, konti og deltagelse | [src/pages/EntryLayout.module.css](src/pages/EntryLayout.module.css) | 17 |
| Forside, konti og deltagelse | [src/pages/HomePage.jsx](src/pages/HomePage.jsx) | 19 |
| Forside, konti og deltagelse | [src/pages/HomePage.module.css](src/pages/HomePage.module.css) | 26 |
| Forside, konti og deltagelse | [src/pages/Navigation.module.css](src/pages/Navigation.module.css) | 34 |
| Forside, konti og deltagelse | [src/pages/UserChoicePage.jsx](src/pages/UserChoicePage.jsx) | 20 |
| Quizopsætning | [src/components/QuizConfiguration.jsx](src/components/QuizConfiguration.jsx) | 233 |
| Quizopsætning | [src/components/QuizConfiguration.module.css](src/components/QuizConfiguration.module.css) | 174 |
| Quizopsætning | [src/components/quizSettings.js](src/components/quizSettings.js) | 19 |
| Singleplayer og fælles indgang | [src/components/QuestionErrorBoundary.jsx](src/components/QuestionErrorBoundary.jsx) | 25 |
| Singleplayer og fælles indgang | [src/components/QuizFlow.jsx](src/components/QuizFlow.jsx) | 264 |
| Singleplayer og fælles indgang | [src/components/ResultScreen.jsx](src/components/ResultScreen.jsx) | 38 |
| Singleplayer og fælles indgang | [src/components/ResultScreen.module.css](src/components/ResultScreen.module.css) | 138 |
| Singleplayer og fælles indgang | [src/components/singleplayerAnswer.js](src/components/singleplayerAnswer.js) | 27 |
| Singleplayer og fælles indgang | [src/components/singleplayerData.js](src/components/singleplayerData.js) | 41 |
| Singleplayer og fælles indgang | [src/components/singleplayerResults.js](src/components/singleplayerResults.js) | 54 |
| Multiplayer | [src/components/LobbyScreen.jsx](src/components/LobbyScreen.jsx) | 279 |
| Multiplayer | [src/components/multiplayerData.js](src/components/multiplayerData.js) | 32 |
| Multiplayer | [src/components/MultiplayerLeaderboard.jsx](src/components/MultiplayerLeaderboard.jsx) | 68 |
| Multiplayer | [src/components/MultiplayerLeaderboard.module.css](src/components/MultiplayerLeaderboard.module.css) | 201 |
| Multiplayer | [src/components/StartCountdown.module.css](src/components/StartCountdown.module.css) | 29 |
| Fælles spilvisning | [src/components/DifficultyIcon.jsx](src/components/DifficultyIcon.jsx) | 13 |
| Fælles spilvisning | [src/components/LeaveQuizButton.jsx](src/components/LeaveQuizButton.jsx) | 97 |
| Fælles spilvisning | [src/components/LeaveQuizButton.module.css](src/components/LeaveQuizButton.module.css) | 82 |
| Fælles spilvisning | [src/components/questionData.js](src/components/questionData.js) | 24 |
| Fælles spilvisning | [src/components/QuestionProgress.jsx](src/components/QuestionProgress.jsx) | 25 |
| Fælles spilvisning | [src/components/QuestionProgress.module.css](src/components/QuestionProgress.module.css) | 55 |
| Fælles spilvisning | [src/components/QuestionScreen.jsx](src/components/QuestionScreen.jsx) | 84 |
| Fælles spilvisning | [src/components/QuestionTimer.jsx](src/components/QuestionTimer.jsx) | 37 |
| Fælles spilvisning | [src/components/QuestionTimer.module.css](src/components/QuestionTimer.module.css) | 36 |
| Fælles spilvisning | [src/components/QuizInterrupted.jsx](src/components/QuizInterrupted.jsx) | 13 |
| Fælles spilvisning | [src/components/Screen.module.css](src/components/Screen.module.css) | 358 |
| Global styling og Vite-rest | [src/App.css](src/App.css) | 184 |
| Global styling og Vite-rest | [src/index.css](src/index.css) | 183 |
| **I alt** |  | **3.206** |

### Backendens applikationskode

| Ansvar | Fil | Linjer |
|---|---|---:|
| Opstart | [java/Main.java](../Quiz/src/main/java/bybjerrum/Main.java) | 12 |
| HTTP og WebSocket | [java/controller/CategoryController.java](../Quiz/src/main/java/bybjerrum/controller/CategoryController.java) | 15 |
| HTTP og WebSocket | [java/controller/QuestionController.java](../Quiz/src/main/java/bybjerrum/controller/QuestionController.java) | 38 |
| HTTP og WebSocket | [java/controller/QuizController.java](../Quiz/src/main/java/bybjerrum/controller/QuizController.java) | 143 |
| HTTP og WebSocket | [java/controller/QuizWebSocketController.java](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java) | 420 |
| HTTP og WebSocket | [java/controller/SecurityController.java](../Quiz/src/main/java/bybjerrum/controller/SecurityController.java) | 96 |
| Ruter | [java/routes/CategoryRoutes.java](../Quiz/src/main/java/bybjerrum/routes/CategoryRoutes.java) | 15 |
| Ruter | [java/routes/QuestionRoutes.java](../Quiz/src/main/java/bybjerrum/routes/QuestionRoutes.java) | 17 |
| Ruter | [java/routes/QuizRoutes.java](../Quiz/src/main/java/bybjerrum/routes/QuizRoutes.java) | 25 |
| Ruter | [java/routes/SecurityRoutes.java](../Quiz/src/main/java/bybjerrum/routes/SecurityRoutes.java) | 22 |
| Spilregler og importservice | [java/service/QuestionImportService.java](../Quiz/src/main/java/bybjerrum/service/QuestionImportService.java) | 61 |
| Spilregler og importservice | [java/service/QuestionSelection.java](../Quiz/src/main/java/bybjerrum/service/QuestionSelection.java) | 117 |
| Spilregler og importservice | [java/service/QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java) | 595 |
| Databaseadgang | [java/dao/CategoryDAO.java](../Quiz/src/main/java/bybjerrum/dao/CategoryDAO.java) | 59 |
| Databaseadgang | [java/dao/ContestantDAO.java](../Quiz/src/main/java/bybjerrum/dao/ContestantDAO.java) | 22 |
| Databaseadgang | [java/dao/ContestantQuizSessionDAO.java](../Quiz/src/main/java/bybjerrum/dao/ContestantQuizSessionDAO.java) | 106 |
| Databaseadgang | [java/dao/QuestionDAO.java](../Quiz/src/main/java/bybjerrum/dao/QuestionDAO.java) | 109 |
| Databaseadgang | [java/dao/QuizSessionDAO.java](../Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java) | 86 |
| Databaseadgang | [java/dao/UserDAO.java](../Quiz/src/main/java/bybjerrum/dao/UserDAO.java) | 55 |
| Datamodel | [java/entity/Answer.java](../Quiz/src/main/java/bybjerrum/entity/Answer.java) | 33 |
| Datamodel | [java/entity/Category.java](../Quiz/src/main/java/bybjerrum/entity/Category.java) | 28 |
| Datamodel | [java/entity/Contestant.java](../Quiz/src/main/java/bybjerrum/entity/Contestant.java) | 23 |
| Datamodel | [java/entity/ContestantQuizSession.java](../Quiz/src/main/java/bybjerrum/entity/ContestantQuizSession.java) | 38 |
| Datamodel | [java/entity/Difficulty.java](../Quiz/src/main/java/bybjerrum/entity/Difficulty.java) | 9 |
| Datamodel | [java/entity/Question.java](../Quiz/src/main/java/bybjerrum/entity/Question.java) | 36 |
| Datamodel | [java/entity/QuizPhase.java](../Quiz/src/main/java/bybjerrum/entity/QuizPhase.java) | 8 |
| Datamodel | [java/entity/QuizSession.java](../Quiz/src/main/java/bybjerrum/entity/QuizSession.java) | 50 |
| Datamodel | [java/entity/Role.java](../Quiz/src/main/java/bybjerrum/entity/Role.java) | 6 |
| Datamodel | [java/entity/ScoringMode.java](../Quiz/src/main/java/bybjerrum/entity/ScoringMode.java) | 5 |
| Datamodel | [java/entity/User.java](../Quiz/src/main/java/bybjerrum/entity/User.java) | 43 |
| API- og importdata | [java/dto/AnswerRequestDTO.java](../Quiz/src/main/java/bybjerrum/dto/AnswerRequestDTO.java) | 11 |
| API- og importdata | [java/dto/AnswerResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/AnswerResponseDTO.java) | 12 |
| API- og importdata | [java/dto/CurrentQuestionDTO.java](../Quiz/src/main/java/bybjerrum/dto/CurrentQuestionDTO.java) | 17 |
| API- og importdata | [java/dto/LoginRequestDTO.java](../Quiz/src/main/java/bybjerrum/dto/LoginRequestDTO.java) | 14 |
| API- og importdata | [java/dto/ProviderQuestionDTO.java](../Quiz/src/main/java/bybjerrum/dto/ProviderQuestionDTO.java) | 17 |
| API- og importdata | [java/dto/QuestionResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuestionResponseDTO.java) | 18 |
| API- og importdata | [java/dto/QuestionTdbDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuestionTdbDTO.java) | 17 |
| API- og importdata | [java/dto/QuizAnswerResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizAnswerResponseDTO.java) | 15 |
| API- og importdata | [java/dto/QuizStatusDTO.java](../Quiz/src/main/java/bybjerrum/dto/QuizStatusDTO.java) | 17 |
| API- og importdata | [java/dto/RegisterRequestDTO.java](../Quiz/src/main/java/bybjerrum/dto/RegisterRequestDTO.java) | 14 |
| API- og importdata | [java/dto/StartQuizRequestDTO.java](../Quiz/src/main/java/bybjerrum/dto/StartQuizRequestDTO.java) | 23 |
| API- og importdata | [java/dto/TdbResponseDTO.java](../Quiz/src/main/java/bybjerrum/dto/TdbResponseDTO.java) | 13 |
| Spørgsmålsmapping | [java/mapper/QuestionMapper.java](../Quiz/src/main/java/bybjerrum/mapper/QuestionMapper.java) | 53 |
| Spørgsmålsimport | [java/provider/AiQuestionProvider.java](../Quiz/src/main/java/bybjerrum/provider/AiQuestionProvider.java) | 14 |
| Spørgsmålsimport | [java/provider/QuestionProvider.java](../Quiz/src/main/java/bybjerrum/provider/QuestionProvider.java) | 10 |
| Spørgsmålsimport | [java/provider/TdbQuestionProvider.java](../Quiz/src/main/java/bybjerrum/provider/TdbQuestionProvider.java) | 75 |
| Tokenhåndtering | [java/security/TokenService.java](../Quiz/src/main/java/bybjerrum/security/TokenService.java) | 54 |
| Indbygget browserklient | [resources/public/index.html](../Quiz/src/main/resources/public/index.html) | 113 |
| Indbygget browserklient | [resources/public/script.js](../Quiz/src/main/resources/public/script.js) | 554 |
| Indbygget browserklient | [resources/public/style.css](../Quiz/src/main/resources/public/style.css) | 118 |
| **I alt** |  | **3.471** |

### Øvrige tekstfiler

| Projekt | Gruppe | Fil | Linjer |
|---|---|---|---:|
| Frontend | Eksekverbar konfiguration | [src/backendConfig.js](src/backendConfig.js) | 2 |
| Frontend | Tests og manuelle prøver | [test/feedback.test.js](test/feedback.test.js) | 343 |
| Frontend | Tests og manuelle prøver | [test/multiplayerData.test.js](test/multiplayerData.test.js) | 67 |
| Frontend | Tests og manuelle prøver | [test/questionData.test.js](test/questionData.test.js) | 140 |
| Frontend | Tests og manuelle prøver | [test/quizSettings.test.js](test/quizSettings.test.js) | 30 |
| Frontend | Tests og manuelle prøver | [test/routing.test.js](test/routing.test.js) | 86 |
| Frontend | Dokumentation | [AGENTS.md](AGENTS.md) | 75 |
| Frontend | Dokumentation | [MULTIPLAYER-QA.md](MULTIPLAYER-QA.md) | 135 |
| Frontend | Dokumentation | [PROJECT.md](PROJECT.md) | 224 |
| Frontend | Dokumentation | [README.md](README.md) | 16 |
| Frontend | Dokumentation | [SINGLEPLAYER-QA.md](SINGLEPLAYER-QA.md) | 147 |
| Frontend | Konfiguration | [.codex/rules/manual.rules](.codex/rules/manual.rules) | 9 |
| Frontend | Konfiguration | [.env.development](.env.development) | 2 |
| Frontend | Konfiguration | [.env.production](.env.production) | 2 |
| Frontend | Konfiguration | [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | 53 |
| Frontend | Konfiguration | [.gitignore](.gitignore) | 24 |
| Frontend | Konfiguration | [eslint.config.js](eslint.config.js) | 21 |
| Frontend | Konfiguration | [package.json](package.json) | 29 |
| Frontend | Konfiguration | [vite.config.js](vite.config.js) | 7 |
| Frontend | Genereret låsefil | [package-lock.json](package-lock.json) | 2.565 |
| Backend | Eksekverbar konfiguration | [java/config/ApplicationConfig.java](../Quiz/src/main/java/bybjerrum/config/ApplicationConfig.java) | 179 |
| Backend | Eksekverbar konfiguration | [java/config/HibernateConfig.java](../Quiz/src/main/java/bybjerrum/config/HibernateConfig.java) | 132 |
| Backend | Eksekverbar konfiguration | [java/utils/Utils.java](../Quiz/src/main/java/bybjerrum/utils/Utils.java) | 32 |
| Backend | Tests og manuelle prøver | [security.http](../Quiz/security.http) | 43 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/controller/QuestionControllerTest.java](../Quiz/src/test/java/bybjerrum/controller/QuestionControllerTest.java) | 271 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/controller/QuizControllerTest.java](../Quiz/src/test/java/bybjerrum/controller/QuizControllerTest.java) | 335 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/controller/QuizFiltersTest.java](../Quiz/src/test/java/bybjerrum/controller/QuizFiltersTest.java) | 246 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/controller/QuizWebSocketControllerTest.java](../Quiz/src/test/java/bybjerrum/controller/QuizWebSocketControllerTest.java) | 854 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/entity/UserTest.java](../Quiz/src/test/java/bybjerrum/entity/UserTest.java) | 31 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/service/MultiplayerScoringTest.java](../Quiz/src/test/java/bybjerrum/service/MultiplayerScoringTest.java) | 33 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/service/QuestionSelectionTest.java](../Quiz/src/test/java/bybjerrum/service/QuestionSelectionTest.java) | 52 |
| Backend | Tests og manuelle prøver | [src/test/java/bybjerrum/service/QuizServiceTest.java](../Quiz/src/test/java/bybjerrum/service/QuizServiceTest.java) | 331 |
| Backend | Tests og manuelle prøver | [test.http](../Quiz/test.http) | 12 |
| Backend | Dokumentation | [AGENTS.md](../Quiz/AGENTS.md) | 75 |
| Backend | Dokumentation | [README.md](../Quiz/README.md) | 246 |
| Backend | Databasescript | [docs/expand-difficulty-constraints.sql](../Quiz/docs/expand-difficulty-constraints.sql) | 14 |
| Backend | Konfiguration | [.codex/rules/manual.rules](../Quiz/.codex/rules/manual.rules) | 9 |
| Backend | Konfiguration | [.env.example](../Quiz/.env.example) | 1 |
| Backend | Konfiguration | [.github/workflows/workflow.yml](../Quiz/.github/workflows/workflow.yml) | 39 |
| Backend | Konfiguration | [.gitignore](../Quiz/.gitignore) | 40 |
| Backend | Konfiguration | [.run/Main.run.xml](../Quiz/.run/Main.run.xml) | 18 |
| Backend | Konfiguration | [Dockerfile](../Quiz/Dockerfile) | 15 |
| Backend | Konfiguration | [pom.xml](../Quiz/pom.xml) | 178 |
| Backend | Konfiguration | [resources/config.properties](../Quiz/src/main/resources/config.properties) | 1 |
| Backend | Konfiguration | [resources/logging.properties](../Quiz/src/main/resources/logging.properties) | 1 |
| Backend | Konfiguration | [resources/simplelogger.properties](../Quiz/src/main/resources/simplelogger.properties) | 2 |
