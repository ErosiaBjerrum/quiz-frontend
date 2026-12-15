# Fase 3 – samlet kvalitetssikring af BornQuiz 1.0

Gennemgang af frontend `52f0447` og backend `e0f4a4a` den 15. december 2026. Grundlaget er PROJECT.md, de to AGENTS.md, tidligere QA-rapporter, kode, offentlige advisories og lokale kørsler. Kodehenvisninger med `Quiz/` peger på backendrepositoriet.

## Udgivelsesvurdering

BornQuiz har en brugbar 1.0-kerne med serverstyrede spilleregler, et forståeligt React-flow og betydelig dækning af konto- og multiplayergrænser. Sikkerhedsopdateringerne under fund 01 og 04 er verificeret i fase 3A. Atomisk pointgemning og rundeskift i multiplayer er verificeret i fase 3B. Før offentlig udgivelse anbefales det fortsat at sikre en eksplicit driftsprocedure for at lukke igangværende rum og anvende migrationer. Yderligere strukturændringer i React kan vurderes uafhængigt af udgivelsen.

Alvorlighedsgraderne gælder projektets udgivelse. En advisories egen CVSS eller kategori fremgår af kilden og bruges sammen med appens faktiske afhængigheder og anvendelse. Gennemgangen bekræftede ingen P0 i BornQuiz. Produktionssikkerhed og produktionsopsætning er ikke afprøvet.

## Fund

| Id | Alvor | Evidens | Problem, årsag og konsekvens | Placering | Anbefaling og anslået omfang |
|---|---|---|---|---|---|
| 01 | P1 | **Afhjulpet i fase 3A.** Oprindelig version verificeret. Konsekvens for deployment vurderet ud fra advisories. | Javalin 6.7.0 brugte Jetty 11.0.25, herunder den WebSocket-parser, BornQuiz benytter. Versionen var berørt af kendte fejl i både HTTP- og WebSocket-behandling. Sårbarheden i WebSocket-parseren ligger før BornQuiz' egen adgangskontrol og kan påvirke tilgængeligheden af hele backenden. | `Quiz/pom.xml:63`, `Quiz/src/main/java/bybjerrum/config/ApplicationConfig.java:168`. | Opdateret til Javalin 7.3.0 og Jetty 12.1.15. Den pakkede Jetty-kæde, HTTP, CORS og WebSocket-funktionaliteten er verificeret i fase 3A. [Jetty HTTP](https://github.com/jetty/jetty.project/security/advisories/GHSA-355h-qmc2-wpwf), [Jetty WebSocket](https://github.com/jetty/jetty.project/security/advisories/GHSA-85fq-fc5f-7j7g), [Javalins migrationsvejledning](https://javalin.io/migration-guide-javalin-6-to-7). |
| 02 | P1 | **Afhjulpet i fase 3B.** Reproduceret og gentestet med kontrollerede skrivefejl i isoleret PostgreSQL. | Hver deltagers point og svarstatus blev tidligere gemt separat fra fasen. Fejl på anden pointskrivning efterlod pointene 2 og 0 for to rigtige svar. En fejl ved rundeskift kunne efterlade nogle af svarene nulstillet. | `Quiz/src/main/java/bybjerrum/service/QuizService.java`, `Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java`, `Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java`. | Point og fase samt rundeskift og nulstilling gemmes nu i hver sin atomiske transaktion under rumlåsen. Rollback, beskyttelse mod dobbelt pointtildeling og synlig afbrydelse er verificeret. Fase 3C håndterer rum, hvis afbrydelse ikke kunne gemmes, mens databasen var utilgængelig. |
| 03 | P1 | Kode, dokumentation og databaserundtur i fuld suite. Driftsproceduren kræver separat miljø. | 6D ændrer databasen via to eksplicitte SQL-scripts, mens Hibernate også har automatisk skemaopdatering slået til i normal og deployed drift. Den relevante fremmednøgels adfærd afhænger af migreringsvejen. En blandet opstart med gamle og nye processer risikerer uens kontrakter. Genstart fjerner desuden flygtig rum- og billettilstand, mens uafsluttede rum kan blive liggende som aktive i databasen. | `Quiz/src/main/java/bybjerrum/config/HibernateConfig.java:103`, `Quiz/docs/add-question-history.sql:2`, `Quiz/docs/add-question-presentation-receipts.sql:2`, `Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java:153`, `Quiz/README.md:328`. | Gennemfør en separat godkendt driftsprøve med kopi, backup/restore, lukning af gamle rum, sekventielle migrationer og efterfølgende skemavalidering. Bevar resultater og frigør koder til afbrudte rum. Mellemstor, ca. ½–1 dag til procedure og prøve. |
| 04 | P2 | **Afhjulpet i fase 3A.** Oprindelige pakkeversioner verificeret. Tilgængelighed af de berørte kodeveje er delvist vurderet. | JDBC 42.6.0, Jackson 2.20.0 og transitiv Guava 33.1.0-jre var omfattet af advisories. Flere kræver særskilte funktioner såsom en bestemt JDBC-tilstand, Jackson-parser, annotation eller Java-objektdeserialisering. Kodegennemgangen viser almindelig JDBC med bundne parametre og DTO-baseret JSON. JDBC anvendes desuden med databaseindstillinger leveret uden for repoet ved deployment. | `Quiz/pom.xml:16` og `:57`, `Quiz/src/main/java/bybjerrum/config/HibernateConfig.java:114`, `Quiz/src/main/java/bybjerrum/controller/SecurityController.java:238`. | Opdateret til PostgreSQL JDBC 42.7.15, Jackson 2.23.1 via Jacksons BOM og transitiv Guava 33.8.0-jre. Produktions-JAR og regressionsopførsel er verificeret i fase 3A. [pgJDBC release notes](https://github.com/pgjdbc/pgjdbc/releases), [Jackson-advisory](https://github.com/FasterXML/jackson-core/security/advisories/GHSA-7hhh-6rmp-j9qf), [Guava-advisory](https://github.com/advisories/GHSA-xxph-c9ww-hj94). |
| 05 | P2 | Kodegennemgang og test med forsinket baggrundsskriver. | Efter sidste svar kan en ny quiz læse historikken, før den sidste visning er gemt. Den afgrænsede kø beskytter hukommelsen, og ved databasefejl eller fuld kø logges problemet. Det betyder, at spil kan fortsætte med ufuldstændig historik under driftsproblemer. | `Quiz/src/main/java/bybjerrum/service/QuizService.java:48` og `:154`, `Quiz/src/main/java/bybjerrum/service/QuestionPresentationService.java:17`, `Quiz/src/main/java/bybjerrum/dao/QuestionHistoryDAO.java:43`. | Gør køforsinkelse og afvisninger målbare ved drift. Beslut ud fra observationer, om version 1.0 behøver at synkronisere en kontos hurtige quizovergang. Hvis ja, anvend en afgrænset ventetid for de relevante registreringer uden at blokere alle spil på en fælles kø. Lille til mellemstor, ca. ½–1 dag. |
| 06 | P2 | **Rumlevetid afhjulpet i fase 3C.** Delvist reproduceret i Chrome. Genstartseffekten er vurderet ud fra kode. | Rumkoder reserveres af alle ikke-afsluttede rækker. En gæst kunne deltage alene i et gemt rum uden en aktiv vært og blev stående på ventebeskeden. Hvis værten aldrig når at åbne WebSocket, eller en proces forsvinder, mangler en almindelig slutovergang for rummet. Singleplayer-deltagertokens har heller ingen serverstyret udløbstid. Løbende oprydning af udløbne refresh-sessioner er en driftsopgave. | `Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java:99` og `:153`, `Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java:130` og `:352`, `Quiz/src/main/java/bybjerrum/entity/RefreshSession.java:43`, `Quiz/README.md:330`. | Uåbnede rum udløber, og efterladte aktive rum lukkes ved genstart. Retention for deltagertokens, refresh-sessioner og historikkvitteringer afklares ved deploymentkontrollen. |
| 07 | P2 | Kodegennemgang. Proxy, trafiktal og driftsgrænser afventer særskilt prøve. | Loginbegrænsningen er per kombination af klientadresse og e-mail i en enkelt proces. Den er egnet til gentagne forsøg på samme konto fra samme adresse, men sætter ingen samlet grænse for autentificeringsarbejde eller oprettelse af konti. Deployed klientadresse læses fra forwarding-headeren og forudsætter en korrekt afgrænset proxy. | `Quiz/src/main/java/bybjerrum/security/LoginAttempts.java:14` og `:27`, `Quiz/src/main/java/bybjerrum/controller/SecurityController.java:57` og `:230`. | Verificér at backenden kun modtager trafik gennem den betroede proxy, og at klientadressen er korrekt. Vurder en simpel trafikgrænse ved proxyen som supplement til kontoens eksisterende beskyttelse. Lille til mellemstor, ca. ½ dag plus driftsprøve. |
| 08 | P2 | **Afhjulpet i fase 3D.** Verificeret i frontendtests og med Chrome mod isoleret PostgreSQL. | Midlertidige fejl under login kunne blive fortolket som gæstetilstand. Kategorihentning kunne hænge, og et afvist multiplayersvar kunne fortsat fremstå valgt. | `src/App.jsx`, `src/components/QuizConfiguration.jsx`, `src/components/LobbyScreen.jsx`. | Login får ét automatisk forsøg igen og derefter en tydelig fejlvisning. Kategorier bruger fælles timeout. Afviste svar mister markeringen, og relevante multiplayerfejl vises på den aktuelle skærm. |
| 09 | P2 | **Delvist afhjulpet i fase 3E.** Kodegennemgang og to samtidige rum mod isoleret PostgreSQL. | Score, svar og rundeskift er samlet i en stor service, men genindlæser ofte quiz med alle spørgsmål og svar og henter deltagere igen i flere SessionFactory-operationer. Der er en fælles scheduler til alle rum, og dens opgaver kan blokere på database eller en rumlås. Det kan ved samtidige rum give forsinkede countdown- eller timeoutbeskeder. | `Quiz/src/main/java/bybjerrum/dao/QuizSessionDAO.java:39`, `Quiz/src/main/java/bybjerrum/service/QuizService.java:442` og `:496`, `Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java:53` og `:438`. | Timeoutens ekstra quizopslag er fjernet. Den fælles schedulertråd er en accepteret begrænsning, da langsomme databaseoperationer eller rumlåse kan forsinke andre rum. |
| 10 | P2 | **Afhjulpet i fase 3E.** Statisk workflowkontrol og lokale tests. | Frontendens deploy-workflow kører lint og build, men inkluderer ikke `npm test`. Backendens workflow kører Maven package på pull requests og pushes, og den viste arbejdsgang omfatter også publiceringstrin. Ét grønt build alene giver derfor forskellig kvalitetssikring i de to repositories. | `quiz-frontend/.github/workflows/deploy.yml:26`, `Quiz/.github/workflows/workflow.yml:4` og `:25`. | Frontend kræver test, lint og build før deployment. Backend kører Maven før Docker-publicering, som er begrænset til push til master. |
| 11 | P3 | **Kodeoprydning gennemført i fase 3E.** Referencekontrol og loginregressioner bestod. | `LobbyScreen` rummer transport, ur, protokolvalidering og præsentation i én komponent. `ContestantDAO` og `AiQuestionProvider` har ingen fundet brug i app eller tests, mens `User.verifyPassword` kun bruges direkte i enhedstest og login har sin egen BCrypt-håndtering af ukendt bruger. | `src/components/LobbyScreen.jsx:30`, `Quiz/src/main/java/bybjerrum/dao/ContestantDAO.java:9`, `Quiz/src/main/java/bybjerrum/provider/AiQuestionProvider.java:8`, `Quiz/src/main/java/bybjerrum/entity/User.java:58`. | De tre ubrugte kodeelementer er fjernet. Loginets dummy-hash er bevaret. React-strukturen vurderes i fase 3F. |
| 12 | P3 | Kodegennemgang. Ingen påvist driftsbelastning. | Det offentlige spørgsmålskatalog indlæser spørgsmål og tilhørende svar samlet. Det sender ikke facitflag, men fulde katalogudtræk er dyre og bruges ikke af den nuværende quizfrontend. Importen har flere opslag pr. spørgsmål og gemmer hver for sig, så DB-unikhed og en forudsigelig batchadfærd bør vurderes ved større indholdsimport. | `Quiz/src/main/java/bybjerrum/routes/QuestionRoutes.java:13`, `Quiz/src/main/java/bybjerrum/dao/QuestionDAO.java:28`, `Quiz/src/main/java/bybjerrum/mapper/QuestionMapper.java:14`, `Quiz/src/main/java/bybjerrum/service/QuestionImportService.java:23`. | Afklar katalogets brug før pagination eller fjernelse. Fastlæg importens behov for unikhed og delvis succes, når indholdsarbejdet påbegyndes. Lille til mellemstor, ½–1 dag. |
| 13 | P2 | **Afhjulpet for ny oprydning i fase 3C.** Verificeret i isoleret PostgreSQL. | Når en multiplayerdeltager forlader et rum, kan deltagelsesrækken blive slettet, mens den separate spillerpost med visningsnavnet bevares. Senere kontosletning kan kun finde poster med en bevaret kontorelation. Det efterlader en unødvendig kopi af visningsnavnet i databasen. Effekten gælder frakoblede spillerposter, som ikke længere bruges i resultatlister. | `Quiz/src/main/java/bybjerrum/service/QuizService.java:433`, `Quiz/src/main/java/bybjerrum/dao/ContestantQuizSessionDAO.java:71`, `Quiz/src/main/java/bybjerrum/dao/UserDAO.java:79`. | Frakoblede spillerposter slettes atomisk, når ingen deltagelse eller værtsreference bruger dem. Oprydning af eksisterende rækker afventer særskilt godkendelse. |
| 14 | — | **Publiceringsbetingelser afhjulpet i fase 3E.** Statisk verificeret. | Docker-publicering kunne køre ved pull requests og push til andre branches end master. | `Quiz/.github/workflows/workflow.yml`. | Docker-trinnene kræver push til master og bestået Maven-build. Fire eksisterende action-versioner udestår til deployment i fase 5. |
| 15 | — | **Afhjulpet i fase 3D.** Fund fra den uafhængige kodegennemgang, verificeret med to Chrome-faner. | Quizoprettelse og deltagelse kunne efter automatisk sessionsfornyelse fortsætte med adgangstokenet fra en anden konto, hvis kontoen var skiftet i en anden fane. | `src/App.jsx`, `src/auth.js`, `src/components/QuizFlow.jsx`. | Den fælles kontokontrol stopper handlingen, hvis den fornyede session har et andet konto-id. Begge veje til sessionsfornyelse blev verificeret. |

## Arkitektur, sikkerhed og dataintegritet

- **Thin Client, Fat Server.** Javalin autoriserer rummet og beregner point, tidsfrister, korrekt svar, stilling og historikbaseret udvalg. React indsamler filtervalg, viser runder og håndterer navigation. Singleplayerens lokale antal rigtige er afledt af serverfeedback, mens resultatets point kommer fra serveren. Timeren er en visning af serverens tidsfrist.
- **KISS, DRY og YAGNI.** DTO'er, funktioner til validering af spørgsmålsdata og genbrug af spørgsmåls- og resultatskærme giver genkendelige grænser. Det største praktiske problem er transaktionsdelingen i multiplayer, ikke antallet af klasser. Det præcise udvalg er matematisk komplekst, men er afgrænset til to services og har referenceprøver mod udtømmende delmængder. Dokumentér invarianterne og behold algoritmen, så længe den målte opstart er acceptabel.
- **Frontend til eksamen.** Komponenterne giver konkrete eksempler på kontrollerede formularer, props, route-baseret navigation, state, refs og oprydning fra `useEffect`. `QuizFlow.jsx` og `LobbyScreen.jsx` er de mest krævende at forklare. Beskriv dem som en række mulige skærmtilstande. Behold timeout, servervalidering og effekternes oprydning, som har synlig betydning for spillet. `navigator.locks` er det sværeste browsergreb og har et konkret formål med roterende cookies på tværs af faner.
- **Konti.** Sessionsbundne og signerede JWT'er, kort adgangslevetid, hash og rotation af refresh-tokens, tilbagekaldelse ved logout og sletning samt `HttpOnly` og `SameSite=Strict` er konsistente. Lokalt HTTP og deployed `Secure` er separate konfigurationer. Auth-mutationer kontrollerer oprindelse, når den er angivet, og kræver en specifik header. Google bruger signatur, issuer, audience, udløb, verificeret e-mail og engangsnonce bundet til browseren. Google-tolerancen gælder udstedelsestid. Ingen faktiske hemmeligheder blev læst ud eller delt. En mønstersøgning i det sporede snapshot fandt ingen private nøgler eller almindelige tokenformater. Backendens lokale `.env` er ignoreret.
- **Spil og adgang.** Lobbybillet, deltagertoken og login har forskellige formål. Tokens valideres mod det specifikke rum, og værtskommandoer verificeres på serveren. Active-game DTO'er og katalogets svar indeholder tekst og id'er uden korrekthedsflag. Det korrekte svar frigives i feedback. Begge modeller beregner point på serveren. Vurderingen af afhængigheder og adgangskode er defensiv og omfatter ikke test af misbrug eller trafik mod deployment.
- **Samtidighed.** Optagelse, quizstart og kontosletning bruger eksplicitte konto- og rumlåse. Sletning tager kontolås før rumlås i stigende rumrækkefølge. Skriveren kontrollerer, at kontoen stadig lever. Kvitteringsmaske og samlet visning opdateres i samme transaktion. PostgreSQL-constraints håndhæver én deltagelse pr. konto og quiz, unikke koder og tokens, gyldige kvitteringsmasker og én historikpost pr. konto og spørgsmål. Frisk og migreret schema testes. De gennemgåede låseordener og raceprøver viste ingen bekræftet deadlock. Lokale stresstest på flere instanser indgik ikke.
- **Indekser og data.** Historik og kvitteringer har indeks fordelt efter deres almindelige læse- og slettemønstre. `refresh_sessions.user_id` og kontoopslag alene efter `contestantquizsession.user_id` bør måles ved en større datamængde før et nyt indeks. Sammensat deltagelsesunikhed starter med quiz-id og er velegnet til rumopslag. Vurder en formel databevaringspolitik sammen med oprydning, så point og aggregathistorik bevares efter gældende beslutninger.

## Afhængighedskontrol

npm Audit returnerede **0** registrerede advisories med og uden udviklingsafhængigheder. OSV blev spurgt om de præcise koordinater fra Maven-testklassestien, inklusive transitiver og testafhængigheder. **99** koordinater gav **7** matches på pakkeniveau. Kørsel mod den præcise klassevej er vigtig, fordi Javalin trækker flere Jetty-moduler ind. Producentens rådgivning tilføjede et særskilt verificeret WebSocket-match på version 11.0.25.

| Maven-pakke | Version | OSV-advisories |
|---|---|---:|
| `org.postgresql:postgresql` | 42.6.0 | 2 |
| `com.fasterxml.jackson.core:jackson-databind` | 2.20.0 | 12 |
| `com.fasterxml.jackson.core:jackson-core` | 2.20.0 | 4 |
| `org.eclipse.jetty:jetty-server` | 11.0.25 | 1 |
| `org.eclipse.jetty:jetty-http` | 11.0.25 | 3 |
| `org.eclipse.jetty:jetty-security` | 11.0.25 | 1 |
| `com.google.guava:guava` | 33.1.0-jre | 1 |

Tallene er fund i databaserne under denne gennemgang. En berørt komponentversion verificerer ikke i sig selv, at BornQuiz aktiverer den berørte funktion. For eksempel fandt jeg ingen brug af Jettys Digest-login eller Java-objektdeserialisering af brugerdata i appkoden. En produktions-SBOM og scanning af den valgte OS- og containerimage bør indgå i releasekontrollen efter opdatering. [Jetty Digest-advisory](https://github.com/advisories/GHSA-2fvj-hgj9-j2gr), [OSV](https://osv.dev/).

## Testresultater

| Kontrol | Resultat | Hvad kørslen verificerer |
|---|---|---|
| Maven, fuld suite med JDK 25 og PostgreSQL via Testcontainers | **108 bestod, 0 fejl, 0 sprunget over** | 14 testklasser. Begge spilformer, begge pointmodeller, beståede raceprøver for optagelse, start og svar. Konto og session, begge databaseskemaer og migrering, synlige og forsinkede kvitteringer og sletning under spil. |
| Frontend, fuld suite med Node 26.13.0 | **54 bestod, 0 fejl, 0 sprunget over** | Routing, opsætning, fejl ved REST-kald, spørgsmål og feedback, resultatkomponenter og Google-scriptets indlæsning. |
| ESLint og Vite 8.4.1 | **Bestod** | Lint og produktionsbuild. |
| `git diff --check` i begge repositories | **Bestod** | Kontrol af whitespace. Rapporten er særskilt gennemgået. |

Mavens Google-controllerprøver bruger en simuleret identitetsverifikator mod faktisk Javalin og PostgreSQL. Tokenprøverne bruger lokalt signerede tokens og en simuleret nøglekilde. Migrationstests afprøver frisk schema, overgang fra 6C og opgradering fra den tidlige 6D-markør, herunder constraints, cascade, historikbevarelse og rollback af kontosletning.

Dækningen er stærk, hvor testene ser HTTP-status, fremskridt, point, DB-constraints, kvitteringer, resultat og tilstand for andre spillere. Nogle frontendtests kontrollerer primært statisk rendering eller mockede fetch-kald. De siger mindre om effekter, stale state, netværk under spil og faner med samme login. De samtidige backendtests anvender rigtige WebSocket-forbindelser og PostgreSQL, men timerne følger i flere tilfælde rigtig tid. Det gør kørslerne relativt langsomme og kan gøre dem følsomme over for tunge testværter.

## Performance

Fire scenarier blev målt med produktionsservices, isoleret PostgreSQL 15.3 via Testcontainers og Java 25. Prøven brugte 10.000 syntetiske spørgsmål, 10 registrerede konti, 20 kategorier, fem sværhedsgrader og valgte 20 spørgsmål. I den varierede prøve varierede kontodækningen, tidligere tællere fra 1 til 24 og tidspunktet op til knap 360 døgn. Hvert scenarie havde tre opvarmninger og syv sekventielle målinger med fast referenceur. Målingerne blev lavet lokalt på Windows med Ryzen 7 3700X, 16 logiske processorer, 16 GiB RAM og en benchmark-JVM på 256 MiB til 1 GiB.

| Historik | Set af mindst én deltager | Rækker i historik | Kandidater, median | Historik og rangering, median | Samlet median | Samlet min–maks | Nye i udvalget |
|---|---:|---:|---:|---:|---:|---:|---:|
| Alle spørgsmål usete | 0 | 0 | 34,2 ms | 42,5 ms | 76,2 ms | 61,0–103,6 ms | 20 |
| Halvdelen tidligere set | 5.000 | 50.000 | 30,0 ms | 96,9 ms | 125,8 ms | 107,5–127,8 ms | 20 |
| Samtlige tidligere set | 10.000 | 100.000 | 25,5 ms | 139,9 ms | 166,1 ms | 160,8–175,1 ms | 0 |
| Omfattende, varieret historik | 9.000 | 72.000 | 30,1 ms | 124,6 ms | 154,7 ms | 138,1–166,8 ms | 20 |

Samtlige målinger valgte 20 forskellige spørgsmål, ét fra hver kategori og fire af hver sværhedsgrad. Der blev udført to SQL-forespørgsler pr. udvalg, én for kandidatpuljen og én for historikken. Målet dækker disse to kald og beregningen. HTTP, WebSocket, selve quizstartens skrivninger og samtidige rum ligger uden for målet. Medianerne i delkolonnerne er beregnet hver for sig.

Ved større historik fylder historik og rangering mere end kandidatforespørgslen. Det højeste positive øjebliksbillede af brugt Java-heap før og efter et udvalg var henholdsvis 28,5, 48, 75,5 og 64 MiB i de fire scenarier. Nogle målinger faldt som følge af garbage collection. Det er en indikator på kortvarige allokeringer, ikke et mål for peak, læk eller antal samtidige rum. Tallene viser ingen enkeltstående opstartsflaskehals i det afprøvede setup. Ved parallel opstart er belastning på heap, databaseforbindelser og rumtimere de relevante næste målepunkter.

## Udeståender fra PROJECT.md

### Gentagne multiplayerquizzer

Chrome kørte den faktiske frontend og backend mod isoleret PostgreSQL med særskilte e-mailkonti. En lokal Vite-proxy videresendte HTTP og WebSocket og angav backendens forventede lokale origin. CORS-grænser er særskilt testet direkte i Maven-suiten. Kontrolberegningen gennemgik alle delmængder af fem kandidater og sammenlignede de valgte sæt uafhængigt af den viste rækkefølge. De samme to spillere brugte samme pulje tre gange for hver af de to testpuljer. Hver af de syv gennemførte browserquizzer gav præcis ti visninger, inklusive den ældre lobby med to deltagere.

| Pulje | Quiz | Spørgsmåls-id'er i visningsrækkefølge | Gentagelser forventet / faktisk | Belastning forventet / faktisk |
|---|---:|---|---:|---:|
| 8 spørgsmål med blandet forhistorik | 1 | 41, 40, 37, 38, 39 | 3 / 3 | 128,697 / 128,697 |
| Samme pulje og deltagere | 2 | 38, 41, 37, 40, 39 | 5 / 5 | 430,000 / 430,000 |
| Samme pulje og deltagere | 3 | 37, 39, 38, 40, 41 | 5 / 5 | 617,500 / 617,500 |
| 15 usete spørgsmål | 1 | 66, 65, 74, 72, 76 | 0 / 0 | 0 / 0 |
| Samme pulje og deltagere | 2 | 62, 67, 69, 64, 71 | 0 / 0 | 0 / 0 |
| Samme pulje og deltagere | 3 | 73, 63, 68, 70, 75 | 0 / 0 | 0 / 0 |
| Ældre lobby med gemt liste | 1 | 56, 55, 57, 54, 53 | 3 / 3 | 150,341 / 150,341 |

Alle registreringer var synlige før svaret i de syv forløb, og køen var tom før hvert næste forløb. Højeste observerede tid fra browserprøvens første observation til læsbar historik hos begge spillere var 72 ms. De tre forløb med usete kandidater brugte alle 15 uden overlap. Ved gentagelser steg belastningen som forventet, fordi de valgte spørgsmål fik flere visninger.

### Hurtig quizovergang

| Prøve | Handling | Faktisk resultat |
|---|---|---|
| Almindelig umiddelbar overgang | Send næste quizstart straks efter afsluttende svar via de faktiske REST-endpoints. | 0 gentagelser ved denne overgang. |
| Forsinket sidste skrivejob | Afprøv samme overgang med en kort, kontrolleret databaselås i den isolerede testdatabase. Bekræft, at den rigtige historikskriver venter, før der vælges igen. | Kvitteringsmasken var 15, så fire visninger var gemt. Det femte spørgsmål blev valgt igen i 6 af 8 nye quizstarter. |
| Efter afvikling af køen | Frigiv låsen, afvent tom kø og start igen med samme konto og filter. | Kvitteringsmasken blev 31, og den næste quiz havde 0 gentagelser. |

Dette dokumenterer en mulig synlig forsinkelse ved langsom baggrundsskrivning. Antallet 6 af 8 beskriver den konkrete kørsel med lås og tilfældig udvælgelse. Det er ikke en estimeret sandsynlighed under normal brug.

### Øvrige supplerende prøver

| Prøve | Faktisk resultat |
|---|---|
| Pointgemning efter den sidste multiplayerbesvarelse | Med to rigtige svar fremprovokerede en testregel i PostgreSQL en fejl på den anden pointskrivning. Den gemte stilling var 2–0, fasen var `QUESTION`, og værten fik ingen feedback. Det verificerer fund 02. |
| Gæst, singleplayer og afbrudt browserrute | Gæsten kunne åbne en rigtig quiz. Navigation væk og tilbage til den aktive quizadresse gav den forventede afbrydelsesbesked. |
| Lobby uden aktiv vært | En gæst kunne tilslutte sig en gemt lobby, hvor værten ikke havde en WebSocket. Lobbyen viste én deltager og ventede på værten. Prøven simulerede den gemte tilstand uden at genstarte en server med aktive spil. |
| Profil og kontolivscyklus i browseren | Navneskift blev bekræftet. Logout, e-mail-login og bekræftet kontosletning virkede. Bruger, historik og kvitteringer for den slettede konto forsvandt fra den isolerede database. |

De tidlige supplerende kørsler afdækkede en kompileringsfejl i testfixturen og en forkert forventning til, hvor det ændrede profilnavn skulle læses i DOM'en. Efter rettelser gennemførte den endelige kørsel alle ovenstående forløb. Fejlinjektionen på pointgemningen er et fund i appen.

### Vurdering af ældre lobbyer

Før 6D blev den allerede udvalgte spørgsmålsliste gemt, mens de fulde filtervalg mangler. I browserprøven gennemførte to spillere et rum med denne form og fik alle fem spørgsmål fra den gemte liste. Grenen rekonstruerer ikke det oprindelige kandidatfelt. Den dokumenterede opdateringsprocedure kræver afslutning af aktive rum inden skift, og projektet har ingen automatisk genforbindelse. Bevarelse af afsluttede resultater er derfor et migrationskrav. Kompatibilitet for fortsatte gamle lobbyer har kun praktisk værdi ved en særskilt beslutning om overlap mellem versioner. Ved det beskrevne rollout bør gamle lobbyer lukkes eksplicit. Afgørelsen om at fjerne grenen hører til en senere godkendt ændring. `Quiz/src/main/java/bybjerrum/service/QuizService.java:390`, `Quiz/README.md:328`, `PROJECT.md:49`, `:252`.

### Øvrige åbne produktbeslutninger

Gæstenavn lever i komponentens lokale state. Navigation i singleplayer er funktionelt specificeret, mens øvrig navigationsadfærd stadig er et produktvalg. Den nuværende HashRouter og route-opdeling fungerer for de gennemgåede forløb, og den endelige komponentstruktur er fortsat åben. Hvis der er for få spørgsmål, returnerer backenden en stabil fejl, og React beder brugeren ændre filtre eller antal. Det er den nuværende adfærd, mens en anden håndtering fortsat kræver en produktbeslutning. Disse områder kræver ingen ny funktion for at afslutte denne gennemgang. `PROJECT.md:297`, `src/components/JoinScreen.jsx:7`, `src/App.jsx:65`, `src/components/QuizFlow.jsx:14`.

## Linjeregnskab

Fysiske linjer i sporede kildefiler, inklusive kommentarer og blanke linjer. Genererede filer, assets, dokumentation, pakkelåse og den midlertidige prøvekode er udeladt. HTML-startfilen og de versionsstyrede SQL-migrationer tæller som produktionskode. Bygge- og CI-filer er opgjort separat.

| Repository | Sprog eller filtype | Produktionskode | Testkode |
|---|---|---:|---:|
| Backend | Java | 4.373 | 4.780 |
| Backend | SQL | 84 | 42 |
| Backend | Properties | 4 | 0 |
| Frontend | JSX | 1.465 | 0 |
| Frontend | JavaScript | 194 | 639 |
| Frontend | CSS | 1.326 | 0 |
| Frontend | HTML | 13 | 0 |
| **Samlet** | | **7.459** | **5.461** |

Backendkonfiguration er desuden 256 linjer (XML 202, YAML 39, Dockerfile 15). Frontendkonfiguration er 110 linjer (YAML 53, JS 28, JSON 29). `QuizService.java` har 630 linjer, `QuizWebSocketController.java` 496 og `LobbyScreen.jsx` 250. De tal peger på, hvor en ændring bør ledsages af tydelige scenarietests, og er ingen selvstændig årsag til at refaktorere.

## Afgrænsning og næste godkendelse

Produktionsproxyens headers og cookies, produktionsdata, flere backendinstanser, image-OS og længerevarende belastning på samtidige rum ligger uden for de udførte prøver. De automatiserede browserprøver kørte i lokal headless Chrome. Google-login er desuden efterfølgende verificeret manuelt.

Fase 3C har håndteret afbrudte rum, der fortsat står som aktive efter en databasefejl. Driftsprøven af migrations- og rumlukningsproceduren samt afklaring af retention og den observerede historikforsinkelse er udestående.

## Fase 3A – sikkerhedsopdateringer

**Godkendt den 15. december 2026. Fund 01 og 04 er afhjulpet.** Udgivelsesvurderingen og de oprindelige test- og linjetal ovenfor tager udgangspunkt i revisionerne fra den samlede gennemgang. Tabellen her viser de efterfølgende ændringer og verifikationer.

| Afhængighed | Tidligere | Verificeret i produktions-JAR |
|---|---|---|
| Javalin | 6.7.0 | 7.3.0 |
| Jetty | 11.0.25 | 12.1.15 på alle 22 moduler |
| PostgreSQL JDBC | 42.6.0 | 42.7.15 |
| Jackson | Core og Databind 2.20.0, Annotations 2.20 | Core og Databind 2.23.1, Annotations 2.23 via Jacksons BOM |
| Guava, transitiv | 33.1.0-jre | 33.8.0-jre |

Javalin registrerer ruter og hændelser ved opstart. WebSocket-overvågningen bruger Javalins offentlige `onPong`-API og tæller fortsat øvrig indgående aktivitet. Serveren sender ping hvert 10. sekund og kontrollerer forbindelsen hvert 25. sekund. Ændringerne omfatter backendens POM, opstarts- og rutekonfiguration, WebSocket-controller og WebSocket-testopsætning. Nettoændringen er −6 linjer Java i produktion, +7 linjer testkode og +16 linjer byggekonfiguration.

| Kontrol | Resultat |
|---|---|
| Maven og produktionspakning | 108 tests bestod med isoleret PostgreSQL, inklusive 25 WebSocket-tests og 6 Google-token-tests. Ingen fejl eller oversprungne tests. `target/app.jar` blev bygget og kontrolleret. |
| Frontend | 54 tests bestod. ESLint, Vite-build og `git diff --check` i begge repositories bestod. |
| Afhængighedsscanning | OSV fandt 0 advisories blandt 84 runtimekoordinater fra pakningen og 113 testkoordinater. npm audit rapporterede 0 advisories. |
| HTTP og autentificering | Direkte HTTP-prøver dækkede tilladt og afvist CORS-origin samt preflight. Chrome med den faktiske frontend og den pakkede backend verificerede registrering, profil, sessionsfornyelse, log ud og log ind. |
| Spil i Chrome | En hel singleplayerquiz og en multiplayerprøve mod isoleret PostgreSQL bestod. Browserne forblev tilsluttet gennem to inaktivitetskontroller, viste nedtællingen 5–1, modtog feedback efter 30,06 sekunder ved ubesvaret spørgsmål og viste afbrydelsen hos gæsten, da værten forlod quizzen. |
| Google-login | Chrome verificerede challenge, cookie-attributter og afvisning af en ugyldig credential. Backendtestene validerede signerede tokens med en midlertidig nøgle og en simuleret certifikattjeneste. Brugeren bekræftede efterfølgende manuelt, at Google-login fungerer. |

## Fase 3B – atomiske transaktioner i multiplayer

**Godkendt den 15. december 2026. Fund 02 er afhjulpet.** Fejl ved anden pointskrivning og ved anden nulstilling af svarstatus blev reproduceret med kontrollerede skrivefejl i isoleret PostgreSQL.

Multiplayer tager først rumlåsen i serveren og låser derefter quizrækken i PostgreSQL, før deltagernes tilstand læses. Point og overgang til feedback committes samlet. Rundeskift committer fase, rundeindeks og nulstilling af alle deltageres svar samlet. Fasekontrollen sker under databaselåsen og forhindrer dobbelt pointtildeling. WebSocket-feedback og næste spørgsmål sendes efter commit. Implementeringen genbruger transaktionsmønstret fra singleplayer.

Ved en databasefejl ruller handlingen tilbage. Serveren stopper rummets timere, lukker deltagernes WebSocket-forbindelser og forsøger derefter at gemme rummet som afsluttet. Hvis databasen stadig er utilgængelig, kan den gemte quizrække fortsat stå som aktiv, selv om deltagerne er kommet ud af spillet. Fase 3C tilføjede gentagne afslutningsforsøg og oprydning ved opstart.

- Backendens fulde suite bestod med 111 tests, heraf 28 WebSocket-tests. Regressionerne dækkede rollback, gentaget rundeskift, samtidige afslutningsforsøg, svar ved tidsfristen og begge pointmodeller.
- Frontendens 54 tests, ESLint, Vite-build og `git diff --check` i begge repositories bestod.
- Chrome med faktisk frontend, backend og isoleret PostgreSQL verificerede en fuld singleplayerquiz, klassisk multiplayer med normalt rundeskift samt synlig afbrydelse for begge spillere ved fejl under pointgemning med hastighedsbonus og ved fejl under rundeskift.
- Nettoændringen var +59 linjer produktionskode og +115 linjer testkode i backend. Der var 0 ændrede kodelinjer i frontend.

## Fase 3C – rumlevetid, dataintegritet og oprydning

**Godkendt den 15. december 2026.** En gæst kan kun komme ind i lobbyen, mens værten har en åben WebSocket-forbindelse. Uåbnede lobbyer udløber efter 30 sekunder. Backenden forsøger igen at gemme fejlede rumafslutninger og lukker efterladte aktive multiplayerrum ved opstart. Afsluttede resultater og spørgsmålshistorik bevares.

Spillerposter uden deltagelses- eller værtsreferencer slettes atomisk ved afgang og oprydning ved quizstart. SQL-scriptet til eksisterende overflødige poster er forberedt til en særskilt driftsopgave. Ved nedlukning stoppes scheduleren, og historikkøen får op til to sekunder til at skrive ventende visninger.

- 117 backendtests og 54 frontendtests bestod. De otte målrettede tests, ESLint, Vite-build og `git diff --check` bestod også.
- Chrome med isoleret PostgreSQL bekræftede afvisning uden vært, udløb af rumkoden og en aktiv lobby efter 35 sekunder. Den faktiske quiz kunne derefter startes og afbrydes af værten.
- Oprydningen forudsætter én backendinstans pr. database. Retention for deltagertokens, refresh-sessioner og historikkvitteringer samt en godkendt driftsprøve for migrationer er fortsat udestående.

## Fase 3D – frontendens fejlhåndtering

**Godkendt den 15. december 2026. Fund 08 og 15 er afhjulpet.**

| Problem | Løsning |
|---|---|
| Login gendannes ikke ved en midlertidig fejl | Ved netværksfejl eller HTTP 5xx prøver frontenden automatisk én gang igen. Ved fortsat fejl vises en fejlbesked og en knap til at prøve igen. HTTP 401 afslutter gendannelsen som ugyldig session. En midlertidig fejl under quizopsætning stopper handlingen og giver mulighed for at prøve igen. |
| Kategorihentning kan hænge | Kategorier bruger quizkaldenes timeout på 10 sekunder, inklusive læsning af svaret. Fejlvisningen giver mulighed for en ny hentning. |
| Afvist multiplayerbesvarelse og øvrige serverfejl | Et afvist svar mister markeringen og vises uden bekræftelse. Første klik låser fortsat svaret for runden. Relevante serverfejl vises på lobby-, spørgsmåls- og pointtavleskærmen. |
| Kontoskifte mellem faner | Profilændringer, quizoprettelse og deltagelse bruger samme kontrol af konto-id ved sessionsfornyelse. Ved et andet konto-id stopper handlingen, og brugeren bliver bedt om at genindlæse siden. |

- Den fulde Maven-suite bestod med 117 tests. Frontendens fulde suite bestod med 58 tests, inklusive fire nye regressionstests. ESLint, Vite-build og `git diff --check` i begge repositories bestod.
- Chrome med den faktiske frontend og backend samt isoleret PostgreSQL verificerede automatisk loginforsøg igen, manuel gendannelse efter vedvarende fejl, kategoritimeout med ny hentning og en reel afvisning af en multiplayerbesvarelse. En testproxy fremprovokerede HTTP 503 og en hængende kategoriforespørgsel.
- I to faner med fælles login-cookie blev quizoprettelse stoppet efter HTTP 401 uden et nyt oprettelseskald. Deltagelse blev stoppet inden quizkaldet ved fornyelse på forhånd.
- Nettoændringen var +71 produktionslinjer og +68 testlinjer i frontend. Fase 3D ændrede 0 produktions- og testlinjer i backend.

## Fase 3E – CI/CD og begrænset kodeoprydning

**Godkendt den 15. december 2026.** Frontend kører `npm test`, ESLint og Vite-build før SSH og deployment. Backend kører fortsat Maven ved pull requests til `master` og ved push til `master` og `hibernate`. Docker-login, Buildx og publicering er begrænset til push til `master` efter et bestået Maven-build. SSH og rsync bruges fortsat til frontend og Docker Hub til backend.

`ContestantDAO`, `AiQuestionProvider` og `User.verifyPassword` er fjernet. Testene af adgangskodehashing og login med ukendt bruger er bevaret, inklusive BCrypt-kontrollen med dummy-hash.

Timeout genbruger den transaktion, der låser runden og gemmer point. Det fjerner det separate opslag, der indlæste hele quizzen og dens svar. **Accepteret begrænsning:** Rum deler stadig én schedulertråd. En langsom databaseoperation eller en optaget rumlås kan derfor forsinke andre rum. I den målrettede prøve gennemførte to samtidige rum nedtællingen og modtog feedback inden for fem sekunder efter den seneste svarfrist.

- Otte målrettede backendtests med isoleret PostgreSQL og alle 58 frontendtests bestod. ESLint, Vite-build og `git diff --check` i begge repositories bestod.
- Den statiske eventkontrol bekræftede publiceringsbetingelserne. Actionlint fandt de samme fire forældede Node 16-actions før og efter ændringen. Med de fire kendte runtimefund filtreret fra bestod den statiske kontrol af begge workflows.
- **Udestående til deployment i fase 5:** Opdatér `actions/checkout@v3`, `docker/login-action@v2`, `docker/setup-buildx-action@v2` og `docker/build-push-action@v4` i backendens workflow, og verificér de opdaterede versioner på GitHub Actions.
- Nettoændringen var −32 produktionslinjer og +38 testlinjer i backend samt 0 ændrede produktions- og testlinjer i frontend. Hvert workflow voksede med tre linjer.

## Fase 3F – Afsluttende arkitektoniske forbedringer

**Fase 3F er godkendt.** A1 og B1 er implementeret og verificeret. B2, B3 og C1–C8 er fravalgt. Backend ejer fortsat spilleregler og svarafvisning, mens frontend ejer visningen og den lokale svarmarkering. [Thin Client-gennemgangen](THIN-CLIENT-REVIEW.md)

- **A1 · Ventelobby.** `LobbyWaitingRoom` modtager visningsværdier og handlinger fra `LobbyScreen`. Begge komponenter ligger i [LobbyScreen.jsx](src/components/LobbyScreen.jsx). Socket, protokol og fasehåndtering ligger i den eksisterende komponent. Markup, CSS-klasser, fokuslogik og tilgængelighedsattributter følger den tidligere lobby.
- **B1 · Svarafvisninger.** Serveren sender et valgfrit `code` sammen med den eksisterende `message` i `ERROR.data` ved de fire nedenstående svarafvisninger. React bruger koden, når den findes, og falder kun tilbage på de fire gamle engelske tekster, hvis feltet mangler. Andre fejl følger den tidligere visning. En ubekræftet markering fjernes ved afvisning, og svarmulighederne forbliver låst efter første klik. En bekræftet markering bevares.

| Kode | Betydning | Bevaret engelsk besked i payload |
| --- | --- | --- |
| `INVALID_ANSWER_ID` | Svarets id kan ikke læses eller tilhører ikke den aktuelle runde. | Invalid answer ID |
| `QUESTION_DEADLINE_PASSED` | Svaret kom uden for den aktive svarfrist. | Question deadline has passed |
| `QUESTION_NOT_ACTIVE` | Spørgsmålet modtager ikke svar i den aktuelle spilfase. | Question is not active |
| `ALREADY_ANSWERED` | Spilleren har allerede et registreret svar i runden. | Already answered |

Den gamle frontend kan læse den uændrede `message` fra den nye backend. Den nye frontend kan læse samme felt fra den gamle backend. En ukendt kode får ingen af de fire gamle tekster til at fungere som svarafvisningssignal. Den danske brugerfeedback for de kendte afvisninger er bevaret. [quizData.js](src/components/quizData.js) · [QuizService.java](../Quiz/src/main/java/bybjerrum/service/QuizService.java) · [QuizWebSocketController.java](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java)

Nettoændringen er **+12 frontendlinjer** og **+25 backendlinjer** i produktion. Regressionstestene er ændret med henholdsvis **+24** og **+58** linjer. Antallet af hooks er uændret. Antallet af kald og beskeder er det samme, og feltet føjes kun til de relevante afvisninger.

### Verifikation

| Type | Kontrol og resultat |
| --- | --- |
| Statisk | Ventelobbyens markup og attributter matcher den tidligere version efter erstatning af de flyttede props. Hookkald er talt før og efter. `git diff --check` bestod i begge repositories. |
| Automatiseret frontend | **60 af 60** tests bestod. Dækker alle fire afvisninger med kode og med gammel payload, kodeprioritet ved modstridende tekst, dansk feedback, lås efter afvisning, bekræftet svar og øvrige fejl. ESLint og Vite-build bestod. |
| Automatiseret backend | **21 af 21** målrettede Maven-tests bestod i isoleret PostgreSQL via Testcontainers. Heraf 3 WebSocket-tests, 4 filtertests og 14 servicetests. Den nye WebSocket-test kontrollerer de fire koder med præcis den tidligere tekst, både fejllæst og ukendt svar-id, dublet efter kvittering, svarfrist og at en anden kommando stadig kun får `message`. |
| Chrome med rigtig frontend, Javalin og isoleret PostgreSQL | Vært og gæst blev oprettet fra brugerfladen. Lobbyens knapper, deltagerliste, fokus ved åbning og lukning af afgangsdialogen, nedtælling og faktisk spilstart bestod. Beskeden `READY` blev kort tilbageholdt i testdriveren for at verificere forbindelsestilstanden. En afvisning af ugyldigt svar-id, en dublet efter bekræftelse og en ukendt kommando kom fra den kørende backend. |
| Chrome med kontrollerede beskeder | Browseren viste korrekt dansk feedback og bevarede låsen ved indsprøjtede svarfejl for udløbet frist, inaktivt spørgsmål og ubekræftet dublet. Fejlteksten var bevidst modstridende, så prøven kontrollerede kodeprioriteten. |
| Forskudte versioner i Chrome | Den tidligere frontend fra Git HEAD læste den nye backends faktiske payload med tilføjet kode. Den nye frontend læste en kopi af en faktisk fejlbesked, hvor testdriveren havde fjernet koden for at repræsentere den gamle backend. |

De indledende browserforsøg afdækkede fejl i den midlertidige testdriver og dens konfiguration. Efter rettelser bestod hele den målrettede browsersekvens. Der er ikke udført en produktionsudrulning eller en fuld backendregression i fase 3F.

## Fase 3G – Afsluttende regressionstest

**Fase 3G er godkendt og afsluttet.** Testet den 15. december 2026 på frontend `0256f4644269f9ccc3876a71865a20d515fa2407` og backend `e898583a23e4f8dbf811bd7b46b7c73782255e39`. Appens kildekode, sporede tests og konfiguration er uændret.

### Automatiseret verifikation

| Kontrol | Bestået | Fejlet | Sprunget over | Resultat |
| --- | ---: | ---: | ---: | --- |
| Maven, fuld backend-suite | 119 | 0 | 0 | JDK 25.0.2 og isoleret PostgreSQL via Testcontainers. 15 testklasser, heraf 33 WebSocket-tests. |
| Frontend, fuld `npm test` | 60 | 0 | 0 | Node 26.13.0. |
| ESLint og Vite-produktionsbuild | – | – | – | Bestod. Vite 8.4.1 byggede 138 moduler. |
| Backendens produktionspakning | – | – | – | `mvn -o -B package` byggede `target/app.jar`. Arkivet indeholder `bybjerrum/Main.class`, og manifestet peger på `bybjerrum.Main`. |
| `git diff --check` | – | – | – | Bestod i begge repositories. |

Mavens pakkekørsel sluttede med `BUILD SUCCESS`. Shade meldte overlappende ressourcer, blandt andet licensfiler og en Jetty-servicedeskriptor. Det er en buildobservation med lav alvorlighed. Produktionsarkivet blev inspiceret statisk. Browserprøverne kørte Javalin fra de kompilerede klasser. Det pakkede image og serverstart via den dokumenterede driftspipeline hører til deploymentprøven i fase 5.

### Funktionel browserregression

**Otte af otte scenarier bestod på de samme revisioner**, seks i en bred kørsel og to i en målrettet gentest. Chrome kørte den faktiske React-frontend, Javalin og isoleret PostgreSQL 15.3 med syntetiske spørgsmål og testkonti. En lokal Vite-proxy og separate Chrome-kontekster holdt requests og cookies i testmiljøet. Testdriveren læste historiktællere direkte fra den isolerede database.

| Scenarie | Konkret resultat |
| --- | --- |
| Navigation, gæsteadgang og singleplayer | Ukendt rute førte til forsiden. Gæstevejen virkede, en quiz sluttede med fem rigtige af fem, og genindlæsning under næste aktive quiz viste afbrydelsesskærmen. Gæstens quiz tilføjede ingen kontohistorik. |
| E-mailkonto, profil, session og personlig historik | Registrering returnerede 201, profilens nye navn bestod en genindlæsning med refresh 200, logout gav 204, og login virkede igen. To fulde singleplayerquizzer med samme filtre gav ti forskellige spørgsmål og præcis ti visninger. Første visning var læsbar i databasen før svar. |
| Google-integration med simuleret SDK | En simuleret Google-knap brugte en nonce fra den faktiske challenge med HTTP 200. Chrome modtog HttpOnly- og SameSite=Strict-cookie. Den faktiske backend afviste den ugyldige prøvecredential med HTTP 401, og frontend viste den danske fejl. |
| Klassisk multiplayer for gæster | Lobbyen opdaterede deltagerlisten, gæstens startkommando blev afvist, og begge spillere fik nedtællingen 5–1, timer og samme spørgsmål. Værten styrede fremdriften. Mellemstillingen var 10–10 efter fem spørgsmål, og den fælles slutstilling var 20–20 med delt førsteplads efter ti. |
| Blandet multiplayer og Hastighedsbonus | Registreret vært spillede med en gæst. Efter sletning fra en anden fane fortsatte værten med den eksisterende deltagelse. De gennemførte alle fem runder. Sluttavlen bevarede begge scores og gæstens navn og viste et anonymt værtsnavn. Den slettede konto og dens historik var væk fra konto- og historikaflæsningen. |
| Registreret multiplayer, frist, spillerafgang og forbindelsesafbrydelse | To e-mailkonti og en gæst spillede. Backend sendte `INVALID_ANSWER_ID`, `ALREADY_ANSWERED` og `QUESTION_NOT_ACTIVE`. Browseren viste den danske fejl og holdt svarene låst efter afvisning. Gæsten forlod quizzen via dialogen. De to øvrige nåede timeoutfeedback, hvorefter den tilbageværende spiller fik værtsafbruddet ved lukning af værtsfanen. Hver registreret konto fik én visning. |
| Midlertidig kategorifejl | Testdriveren svarede med simuleret 503. Appen viste fejl og tilbød genforsøg. Den efterfølgende faktiske kategorihentning gav 200 og viste valgmuligheder. |
| Bekræftet værtsafgang | Værten afsluttede lobbyen fra afgangsdialogen og kom til forsiden. Medspilleren fik besked om afbrudt quiz. |

Browserens WebSocket-forløb brugte den rigtige server. Testdriveren ændrede enkelte udgående kommandoer for at fremprovokere afvisninger, som brugerfladen normalt forebygger. Den simulerede kun Google-SDK'et og det midlertidige 503-svar. Indledende browserforsøg havde fixture- og driverfejl ved kompilering, cookie-stier, navigation og CDP-observation af genindlæsning. De blev rettet i de midlertidige værktøjer. De konkrete scenarier ovenfor blev gennemført ved gentest på uændrede produktrevisioner.

### Sikkerhed og dataintegritet

Den fulde backend-suite verificerede sessionsbinding og rotation, afvisning af uventet origin eller manglende auth-header, adgangskontrol for import, ruter og rum, og at manglende, ugyldige og fremmede deltagertokens afvises uden spilændringer. Kontosletning blev afprøvet sammen med ventende visninger, samtidige skrivninger og adgangsbilletter. Migrationstestene kontrollerede frisk skema, opgradering fra 6C og den tidlige 6D-markør, databevarelse og kaskadesletning.

Fejl injiceret i isoleret PostgreSQL verificerede rollback ved pointgemning og rundeskift, og samtidige handlinger blev afprøvet over rigtige WebSocket-forbindelser. Backendtesten dækkede alle fire fejlkoder, inklusive `QUESTION_DEADLINE_PASSED` med tilbageholdt timeoutopgave, så fristafvisningen kunne udløses deterministisk. Den automatiserede Google-verifikation omfattede signerede testtokens, simuleret nøglekilde og kontroller af signatur, audience, issuer, nonce, udløb og tidstolerance. [Backendens testkilder](../Quiz/src/test/java/bybjerrum/)

### Afgrænsninger og næste beslutning

- **Manuel Google-prøve.** Anders bekræftede, at det rigtige Google-login fungerede med hans egen profil. Prøven supplerer den automatiserede Google-verifikation.
- **Kendte, accepterede begrænsninger.** Multiplayer bruger én backendinstans pr. database og én fælles schedulertråd. En langsom databaseoperation eller optaget rumlås kan påvirke andre rum. Visninger skrives asynkront, så en meget hurtig quizovergang kan se forsinket historik ved en langsom baggrundsskriver. Der er fortsat ingen automatisk genforbindelse, værtsrotation eller genoptagelse af afbrudt quiz. Den eksisterende tilbagefaldsgren for ældre lobbyer er bevaret.
- **Tidligere evidens.** 6D's browserprøver dokumenterer ti historikquizzer med 70 visninger og sammenligning med optimale sæt. Fase 3's første gennemgang dokumenterer gentagne multiplayerpuljer, hurtig overgang under databaselås, fallback for ældre lobbyer og fire skaleringstilfælde med 10.000 spørgsmål. Disse resultater beskriver deres tidligere revisioner og bruges som supplement. [Historikprøver](HISTORY-E2E-RESULTS.md) · [Oprindelige målinger](#performance)
- **Fase 5.** Afprøv backup, migrationer og rollback på en isoleret kopi, og luk aktive rum før skift. Verificér Caddy, forwardede klientadresser, CORS og cookie-attributter på den tilsigtede HTTPS-oprindelse samt Google-konfiguration og adminimport. Afklar retention for deltagertokens, udløbne refresh-sessioner og historikkvitteringer samt særskilt rydning af eksisterende spillerposter. Opdatér de fire tidligere identificerede GitHub Actions, og verificér workflows ved en godkendt driftsprøve. [Driftsvejledningen](../Quiz/README.md#deployment) · [Fase 3E](#fase-3e--cicd-og-begrænset-kodeoprydning)

**Funktionelt stop.** BornQuiz 1.0 er godkendt til funktionelt stop efter regressionen og Anders manuelle Google-prøve. Driftsopgaverne behandles i fase 5. Fase 4 afventer drøftelsen af den visuelle vision og arbejdsplanen.
