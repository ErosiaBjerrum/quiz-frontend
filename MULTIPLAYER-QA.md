# BornQuiz multiplayer 1.0 – kvalitetssikring

## Omfang og metode

Kontrollen følger [PROJECT.md](PROJECT.md) §§ 5–11. Begge projekters `AGENTS.md` blev læst. Testene bruger kildekoden i de to lokale arbejdsmapper, inklusive de forudgående, endnu ikke committede ændringer. Frontendens automatiserede tests, ESLint og build suppleres med backendens Maven-suite, faktiske spil mod Javalin, REST- og WebSocket-klienter og Edge ved emulerede skærmbredder. Afprøvningen bruger deterministiske testspørgsmål i PostgreSQL på loopback. Ingen produktionsdata indgår.

Databaseprøven starter den sidst committede backend `e031ae1` på en frisk, isoleret database, opretter data og starter den aktuelle backend på den samme database. Browseren og testklienterne bruger derefter den aktuelle backend.

Klassificering af fund følger konsekvensen for spilleren eller driften. **Kritisk** betyder, at spil eller datasikkerhed er bredt kompromitteret. **Høj** betyder, at en central spilregel kan brydes eller et forløb blokeres. **Middel** betyder mærkbar funktionsfejl med afgrænset påvirkning. **Lav** betyder begrænset bruger- eller driftspåvirkning.

## Faktiske resultater

- Frontend. 52 af 52 tests bestod. ESLint og Vite-build bestod.
- Backend. 40 af 40 Maven-tests bestod. Maven-buildet og pakning af JAR bestod.
- Database. Begge pointkolonner var fraværende i den gamle model. Den gamle server blev stoppet og svarede ikke længere på HTTP før genstart med den nye kode. Hibernate tilføjede begge kolonner. En eksisterende singleplayer-score på 1 blev bevaret, og et eksisterende multiplayer-rum med to deltagere kunne både startes og spilles til ende med Klassisk og slutstillingen 5–5.
- Supplerende kvalitetssikring. **34 særskilte scenarier eller kontroller**, heraf **30 bestået og 4 med reproducerede applikationsfejl**. Tvetydige målinger blev gentaget. Blandt andet brugte den endelige breddekontrol sidens synlige bredde, så en lodret rullebjælke ikke udløste en falsk fejl.
- **8 gennemførte spilforløb** i den særskilte afprøvning, fordelt på 7 multiplayer og 1 singleplayer.

### Gennemførte spilforløb

Tabellen tæller hvert særskilt scenarie én gang. Java-suitens interne spil og gentest af samme scenarie er uden for optællingen.

| Klient og spil | Spillere | Spørgsmål | Verificeret |
|---|---:|---:|---|
| BornQuiz i Edge, Klassisk | 2 | 5 | Klassisk som standard, opsætning frem og tilbage, svarlås og skjult pointtal i feedback. Begge så 5–4 efter spørgsmål 5 og kunne gå til forsiden. |
| BornQuiz i Edge, Hastighedsbonus | 10 | 10 | Otte deltagere brugte direkte WebSocket-klienter. Spiller 11 blev afvist. To browserfaner viste samme pointtavle efter spørgsmål 5 og samme slutstilling med 24.985 og 22.330 point for de to højeste placeringer. Otte spillere på 0 delte tredjeplads og bronze. De to browserbrugere kunne gå til forsiden. |
| Direkte WebSocket-klienter, Hastighedsbonus | 2 | 15 | Kørte samtidig med 20-spørgsmålsrummet. 15 unikke spørgsmål, tre af hver sværhedsgrad og kategorifordeling 7–8. Ens resultat 22.498–22.498 i den kørsel. |
| Direkte WebSocket-klienter, Klassisk | 2 | 20 | Kørte samtidig med 15-spørgsmålsrummet. 20 unikke spørgsmål, fire af hver sværhedsgrad og kategorifordeling 10–10. Ens resultat 60–60. |
| Rum fra den gamle database, Klassisk | 2 | 5 | Identitet, rum og spørgsmål overlevede schemaopgraderingen. Begge så 5–5. |
| Indbygget klient i Edge, Klassisk | 2 | 5 | Begge viste delt førsteplads med 11 point i den kørsel. |
| Indbygget klient i Edge og direkte vært, Hastighedsbonus | 2 | 5 | Den indbyggede klient kunne tilslutte sig et eksisterende bonusrum og viste den samme stilling som værten, 2.500–2.500. |
| BornQuiz singleplayer i Edge | 1 | 5 | Ingen pointmodel eller timer. Optjente point i feedback, 5 af 5 rigtige og tilbage til forsiden. |

### Verificerede grænser og afbrydelser

- Sekventiel optagelse afviser en ukendt kode, et allerede brugt normaliseret navn, spilstart med kun værten, en ellevte spiller og tilslutning efter start. Svarafvisning og rettigheder er desuden kontrolleret i Java-suiten med ugyldige og fremmede deltagertokens, svar uden for aktiv fase, gentagne svar og værtskommandoer fra gæster.
- Begge klienter modtog samme nedtælling og samme spørgsmål med identisk serverfrist. Alle fem sværhedsgrader og hastighedsformlens grænser og afrunding er dækket i Java-suiten. I den særskilte fristprøve blev et svar cirka 650 ms før fristen accepteret, et svar efter automatisk feedback blev afvist, og der kom automatisk feedback trods ubesvarede spørgsmål.
- Otte særskilte WebSocket-afgangsprøver bestod. Gæsten lukkede forbindelsen i lobbyen, værten lukkede under nedtællingen, en gæst forlod bevidst et åbent spørgsmål med to tilbage, og afgang af gæst og vært blev prøvet under feedback. På pointtavlen blev både opdateret stilling med to tilbage og afbrydelse med kun én tilbage eller ved værtsafgang verificeret.
- Et afbrudt spørgsmål sendte ingen nye hændelser, da den oprindelige 30-sekundersfrist udløb. En afbrudt nedtælling sendte heller ingen nye tal eller spørgsmål. Genindlæsning hos værten afbrød spillet for gæsten, som kunne gå til forsiden. Browserens Tilbage hos gæsten lukkede forbindelsen, og den tilbageværende vært fik afbrydelsen.
- Ved 320 px passede lobbyen med ti navne, spørgsmål med fire svar, den midlertidige pointtavle og slutstillingen i bredden. Testdata omfattede navn uden mellemrum på over 80 tegn, spørgsmål på over 200 tegn, lange svar og femcifrede pointtal. De fire svarfelter havde samme højde inden for én pixel. Både korrekt og forkert integreret feedback blev observeret. Slutstillingen med ti spillere passede også ved 360, 768 og 1280 px.

## Reproducerede fejl

### QA-01 · Middel · Rettet · Backend accepterede visuelt dublerede navne med mellemrum

I den isolerede test blev et rum oprettet med navnet `  Prøvenavn  `. Tilslutning til samme rum med navnet `Prøvenavn` returnerede HTTP 200, selv om dubletten skulle afvises. Den almindelige kontrol med forskellig store/små bogstaver og mellemrum i det nye navn virkede, når det allerede gemte navn var trimmet.

**Reproduktion.** Opret et lokalt testrum med mellemrum omkring værtsnavnet via rumoprettelses-API'et. Tilslut en anden deltager med det samme navn uden mellemrum. Deltagerne bliver forskellige nøgler i backendens pointdata, men navnene kan fremstå ens i visningen. React fjerner mellemrum omkring navnene ved almindelig oprettelse og deltagelse.

Kode [QuizService.java, navnekontrol](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L284), [QuizService.java, gemt navn](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L296) og [Contestant.java](../Quiz/src/main/java/bybjerrum/entity/Contestant.java).

**Rettelse.** Serveren trimmer multiplayernavnet ved oprettelse og deltagelse, kontrollerer 1–15 tegn og afviser dubletter uanset store og små bogstaver. Nye deltagernavne gemmes trimmet. Sammenligningen trimmer også allerede gemte navne. Frontenden viser den danske fejlbesked og giver registrerede spillere mulighed for at vælge et spillernavn til quizzen, hvis deres visningsnavn ikke opfylder grænsen.

**Gentest.** Regressionstesten oprettede et rum med `  Søren Åse  `, afviste den tilsvarende indtastning med andre store og små bogstaver og verificerede, at lobbyen returnerede det trimmede navn. Navne på 15 tegn blev accepteret. Blanke navne og navne på 16 tegn blev afvist efter trimning. Alle 19 afgrænsede Java-tests mod isoleret PostgreSQL og 53 frontendtests bestod. Begge builds og ESLint bestod.

### QA-02 · Middel · Rettet · Ugyldig WebSocket-besked giver ufanget fejl uden besked til spilleren

Under en browserprøve blev en ufuldstændig pointtavlebesked simuleret i Edge efter tilslutning til en lokal lobby. Browseren registrerede en ufanget JavaScript-fejl og viste ingen fejlbesked. Prøven ændrede kun browserens testinput. Den etablerer ingen fejl i Java-serverens normale serialisering.

**Reproduktion.** Tilslut React-klienten til en isoleret lobby og lad et testfilter levere en pointtavlebesked med ufuldstændig JSON. Observer konsollen og spillerens skærm.

**Rettelse.** Klienten læser og kontrollerer nødvendige data i spørgsmål, feedback, pointtavler og slutstillinger, før de bruges i spillet. Ved en ugyldig besked, der afbryder spillet, lukkes WebSocket-forbindelsen med det samme. Den eksisterende afbrydelsesskærm viser “Serveren sendte ugyldige spildata. Quizzen kan ikke fortsætte.” og knappen **Til forsiden**.

**Gentest.** Den oprindelige prøve blev gentaget i headless Edge mod en isoleret lokal testlobby med en rigtig WebSocket-forbindelse og simulerede serverbeskeder. Før rettelsen gav `LEADERBOARD:{"scores":` en ufanget `SyntaxError`, og forbindelsen forblev åben uden en fejlbesked til spilleren. Efter rettelsen viste samme besked, en pointtavle uden feltet `scores`, en slutstilling med `null` og et spørgsmål med en ugyldig svarmulighed alle afbrydelsesskærmen. I alle fire tilfælde lukkede klienten forbindelsen før klik på **Til forsiden**, og Edge registrerede ingen ufangede fejl. Et gyldigt forløb i testlobbyen gennemførte nedtælling, spørgsmål, svar, feedback, pointtavle og slutstilling. Alle 58 frontendtests, heraf fem nye regressionstests, samt ESLint og Vite-build bestod.

Den aktuelle klient håndterer parsing og visningskritiske data i [LobbyScreen.jsx](src/components/LobbyScreen.jsx#L30).

### QA-03 · Lav · Udfaset med den indbyggede klient · Fortsætknappen vises før feedback

I et fuldt Klassisk-forløb var værtens **Næste spørgsmål** stadig synlig straks efter overgangen til andet spørgsmål, før spillerne havde svaret. Backenden kræver afsluttet feedback før progression. Forløbet kunne fuldføres, men knappen indikerer en handling, som endnu ikke er tilgængelig. React-klienten har separat styring af fortsætknappen.

**Oprindelig reproduktion.** Spil som vært i den indbyggede klient. Besvar første spørgsmål med alle deltagere og fortsæt. Se på knappen på andet spørgsmål, inden der svares.

**Status efter R01.** React er den eneste brugerflade. Fundet vedrørte den fjernede klient. Backenden håndhæver fortsat, at værten først kan fortsætte efter feedback.

### QA-04 · Høj · Rettet · Mislykket WebSocket-tilslutning efterlader en fraværende spiller i lobbyen

REST-tilslutningen lykkedes. Et kontrolleret lokalt serverendepunkt afviste browserens native WebSocket-oprettelse. Gæsten så forbindelsesfejlen og gik til forsiden. Backendens medlemsliste havde stadig både værten og gæsten efter browserens afgang. Det samme blev observeret med en simuleret forbindelsesfejl. Derfor kan den registrerede gæst tælle med til minimumskravet, selv om gæsten aldrig kunne modtage spillet. Det sidste følger af kodegennemgang.

**Reproduktion.** Opret et lokalt rum. Lad en gæst gennemføre REST-tilslutningen, og afvis WebSocket-forbindelsen under oprettelse. Vælg **Til forsiden** i fejlvisningen. Kontrollér lobbyens deltagerliste fra værtsrollen.

**Rettelse.** REST-tilslutningen udsteder en midlertidig adgangsbillet. Gæsten registreres, når en åben WebSocket-forbindelse godkendes. Lobbyens liste og startkravet bruger de åbne, godkendte forbindelser. Efter et mislykket forsøg kan gæsten bede om en ny billet med samme navn.

**Gentest.** Edge mod den faktiske Java-backend afviste igen det native WebSocket-håndtryk efter et vellykket REST-kald. Værten så kun sig selv, og **Start quiz** var deaktiveret. Gæsten prøvede igen med samme navn. Begge så derefter to deltagere, samme nedtælling, første spørgsmål og feedback. Java-regressionen kontrollerede også, at der kun var én registreret deltagelse før godkendelse, at serveren afviste start med én spiller, og at en ubrugt adgangsbillet blev afvist efter spilstart. Alle 26 afgrænsede Java-tests og 52 frontendtests samt begge builds og ESLint bestod.

Kode [QuizController.java, REST-tilslutning](../Quiz/src/main/java/bybjerrum/controller/QuizController.java#L51), [QuizWebSocketController.java, adgangsbillet](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L60) og [QuizService.java, minimumskontrol](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L332).

## Statiske fund

### QA-S1 · Høj · Løst af QA-04 og verificeret · Optagelse i lobbyen

Ved den oprindelige gennemgang skete kontrol af lobbyfase, deltagernavn og kapacitet før indsættelsen af en deltagelse. Indsættelsen skete i en separat transaktion, og HTTP-tilslutningen delte ikke rummets lås med startkommandoen. Det gav risiko for, at parallelle tilslutninger kunne overskride grænsen eller overlappe spilstart.

**Kodegennemgang efter QA-04.** REST-kaldet udsteder en midlertidig billet. WebSocket-godkendelsen genkontrollerer lobbyfase, navn og kapacitet og gennemfører registreringens databasetransaktion inden for rummets lås. Værtens startkommando bruger samme lås. Kontrollerne og registreringen er dermed atomiske i forhold til andre optagelser og spilstart i den nuværende backend med én Java-proces.

**Gentest.** Problemet kunne ikke reproduceres på den eksisterende applikationskode. To samtidige tilslutninger til den sidste ledige plads gav præcis ti registrerede deltagere. To samtidige tilslutninger med navnene `Freja` og `FREJA` gav én registreret gæst. I fem samtidighedsprøver med tilslutning og spilstart kontrollerede testen, at gæsten enten kom med fra begyndelsen af nedtællingen eller blev afvist og aldrig registreret. En ny tilslutning efter start blev afvist i alle fem prøver. Alle ti WebSocket-integrationstests bestod mod isoleret PostgreSQL, inklusive regressionen for QA-04.

Kode [QuizWebSocketController.java, lås ved start](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L96), [lås ved optagelse](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L142), [QuizService.java, kontrol og registrering](../Quiz/src/main/java/bybjerrum/service/QuizService.java#L276) og [ContestantQuizSessionDAO.java, transaktion](../Quiz/src/main/java/bybjerrum/dao/ContestantQuizSessionDAO.java#L18).

### QA-S2 · Lav · Rettet · Afsluttede rum efterlader poster i serverens rumregister

Serveren fjerner lukkede forbindelser og annullerer de aktive timere. Rummets tomme sæt kan blive stående i `rooms` resten af serverprocessens levetid. Ved længere drift vil registeret derfor kunne vokse med antallet af rum. Fundet er baseret på gennemgang af livscyklussen. Ingen langvarig hukommelsesmåling indgår.

**Rettelse.** Ved normal afslutning og afbrydelse genbruger serveren den eksisterende afgangshåndtering. Rummet fjernes fra registeret, når den sidste registrerede forbindelse er væk. Oprydningen sker under rummets eksisterende lås. En tilslutning, der har ventet på en fjernet lås, slår rummet op igen før godkendelse. Oprydningen fjerner kun posten i hukommelsen og bevarer quizhistorikken i databasen.

**Gentest.** To regressionstests kontrollerede registeret før og efter sidste afgang ved henholdsvis normal afslutning og værtsafbrydelse. Slutpointene blev bevaret efter normal afslutning, og ved værtsafbrydelse blev den afsluttede quiz og dens deltagerposter bevaret. Et afvist forsøg på at tilslutte sig et afsluttet rum efterlod ingen registerpost. Alle 48 backendtests bestod, inklusive 14 WebSocket-integrationstests mod isoleret PostgreSQL med prøver for samtidige tilslutninger og afbrydelse. JAR-pakning, alle 58 frontendtests, ESLint og Vite-build bestod.

Kode [QuizWebSocketController.java, lukning og autentificering](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java), [regressionstests](../Quiz/src/test/java/bybjerrum/controller/QuizWebSocketControllerTest.java).

### QA-S3 · Middel · Udfaset med den indbyggede klient · Klienten kan kun oprette Klassisk

Den indbyggede klient sender antal og sværhedsgrad ved oprettelse og bruger backendens standard, Klassisk. React tilbyder begge modeller. Deltagelse i et rum med Hastighedsbonus fungerede i den indbyggede klient.

**Status efter R01.** React er den eneste brugerflade og tilbyder stadig begge pointmodeller.

### QA-S4 · Middel · Rettet · Ukendt tilstand ved et netværksbrud uden WebSocket-lukning

Før rettelsen passerede to klienter fem spørgsmål og åbnede pointtavlen. Et lokalt TCP-filter droppede herefter trafikken til og fra værten uden at lukke forbindelsen. Gæsten ventede stadig efter 55 sekunder og modtog ingen besked om, at værten var væk.

**Rettelse.** Serveren bruger Javalins native WebSocket-ping hvert 10. sekund efter godkendelse af forbindelsen. Jetty nulstiller sin almindelige inaktivitetstimeout ved både læsning og skrivning, så serveren kontrollerer i stedet Jettys tæller for indgående rammer, herunder browserens automatiske pong. Efter et helt kontrolinterval på 25 sekunder uden indgående rammer lukker serveren forbindelsen. Ved normal afvikling kan der gå op til cirka 50 sekunder fra bruddet til lukningen. Den eksisterende lukkehåndtering anvender reglerne for værts- og gæsteafgang i alle faser. [Javalin 6.7](https://javadoc.io/static/io.javalin/javalin/6.7.0/io/javalin/websocket/WsContext.html#enableAutomaticPings()), [WebSocket-standarden](https://www.rfc-editor.org/rfc/rfc6455.html#section-5.5.2).

**Gentest.** Med samme TCP-filter modtog gæsten `HOST_LEFT` inden for testens 55 sekunder, og rummet var markeret som afsluttet i databasen. I det normale testforløb ventede spillerne 30 sekunder under feedback og fortsatte derefter via pointtavlen til en fælles slutstilling. Alle 46 backendtests bestod, inklusive 12 WebSocket-integrationstests mod isoleret PostgreSQL. Pakning af backendens JAR, alle 58 frontendtests, ESLint og Vite-build bestod.

Kode [QuizWebSocketController.java, forbindelseskontrol](../Quiz/src/main/java/bybjerrum/controller/QuizWebSocketController.java#L183) og [regressionstest](../Quiz/src/test/java/bybjerrum/controller/QuizWebSocketControllerTest.java#L471).

## Gentest efter arbejdspakke 3B

Multiplayer bruger nu JSON-beskeder med `type` og `data` fra serveren. Serveren sender den fulde deltagerliste ved godkendt tilslutning og ved afgang, når rummet fortsætter. Den leverer også startmulighed, fremdrift, næste handling og færdige placeringer. Første besked fra klienten er fortsat `AUTH:<participantToken>`. Se [WebSocket-kontrakten](../Quiz/README.md#multiplayer-websocket).

Maven gennemførte 51 tests, herunder 14 WebSocket-integrationstests, og pakkede backendens JAR. Testene kontrollerede blandt andet godkendelse, deltagerlisten, afgang, fremdrift, låste faseskift, tavse forbindelser og at point først udsendes, når værten åbner pointtavlen eller slutresultatet. Alle 59 frontendtests, ESLint og Vite-build bestod. De oprindelige QA-02-prøver ovenfor beskriver det daværende beskedformat. Regressionstestene for 3B bruger den aktuelle JSON-kontrakt.

Seks lokale prøver bestod i headless Edge mod Javalin og isoleret PostgreSQL:

| Prøve | Observeret resultat |
|---|---|
| Klassisk, 15 spørgsmål og fire spillere | Oprettelse, tilslutning, deltagerlisten ved tilslutning og afgang, værtens startknap, nedtælling og feedback fungerede. Alle fire så pointtavlen efter spørgsmål 5 og 10 og slutstillingen 30, 14, 14 og 0 point med placeringerne 1, 2, 2, 3. |
| Hastighedsbonus, fem spørgsmål | En gæst forlod quizzen under første spørgsmål, og de to tilbageværende gennemførte quizzen. De fik 4.998 og 4.977 point. Slutresultatet åbnede efter feedback på sidste spørgsmål. |
| Deltagerafgang i lobby med to spillere | Værten fik afbrydelsesskærmen, da gæsten forlod quizzen. |
| Værtsafgang under et spørgsmål | Gæsten fik afbrydelsesskærmen med besked om værtsafgang og **Til forsiden**. |
| Singleplayer | Fem spørgsmål blev gennemført. Resultatet viste fem af fem rigtige. |
| Ugyldig WebSocket-besked | Ugyldig JSON og et spørgsmål uden nødvendige data viste afbrydelsesskærmen og lukkede forbindelsen. En ukendt beskedtype blev ignoreret. |

Der var ingen ufangede browserfejl eller REST-kald efter deltagerlisten i de seks prøver.

## Arbejdspakke 3B.2

Multiplayerens aktive visning ligger i én React-tilstand. Klienten behandler JSON-beskeder i én typefordeling og kontrollerer de data, skærmen skal bruge. Ukendte beskeder og et ubrugeligt klokkesvar kan ignoreres. Spørgsmål kan vises uden et kendt sværhedsmærke, og klienten kontrollerer ikke dublerede svar-id'er.

Ved bekræftet afgang lukkes WebSocket-forbindelsen, og spilleren sendes til forsiden. Serverens regler for lukkede forbindelser håndterer afgangen. Forsiden vises uden særskilt kvittering eller genforsøg. Under feedback leverer serveren spillerens eget svarresultat samtidig med det fælles facit. Se [den aktuelle WebSocket-kontrakt](../Quiz/README.md#multiplayer-websocket).

Seks lokale prøver bestod i headless Edge mod Javalin og isoleret PostgreSQL:

| Prøve | Observeret resultat |
|---|---|
| Klassisk, 15 spørgsmål | Fire spillere så deltagerliste, nedtælling, personlig feedback, pointtavler efter spørgsmål 5 og 10 og slutstillingen 30, 14, 14 og 0 med placeringerne 1, 2, 2, 3. Slutstillingen blev stående ved forbindelsestab. |
| Hastighedsbonus, fem spørgsmål | En gæst forlod quizzen under første spørgsmål. De to tilbageværende gennemførte med 5.000 og 4.979 point. |
| Værtsafgang | Værten kom direkte til forsiden efter bekræftelse. Gæsten fik afbrydelsesskærmen og kunne gå til forsiden. |
| Brud på TCP-forbindelsen | Gæsten så en forbindelsesfejl. Værten fik besked om, at der var for få spillere. Begge kunne gå til forsiden. |
| WebSocket-data | Ugyldig JSON, et ubrugeligt spørgsmål og en ubrugelig pointtavle viste afbrydelsen og lukkede forbindelsen. En ukendt type og et ubrugeligt klokkesvar blev ignoreret. |
| Singleplayer | Spilleren gennemførte med fem af fem rigtige og gik til forsiden. |

Prøverne kontrollerede også fokus på **Bliv** og retur af fokus ved lukning af afgangsdialogen. Der var ingen ufangede browserfejl eller REST-opslag efter deltagerlisten.

Alle 54 frontendtests, ESLint og Vite-build bestod. Backendens fulde suite kørte 51 tests, herunder 14 beståede WebSocket-integrationstests. En filtertest læste gæstens feedback fra den forkerte runde. Efter rettelse af testen bestod alle fire filtertests i en særskilt gentest. Backendens JAR-build bestod.

## Arbejdspakke 5A

Headless Edge mod lokal Javalin og isoleret PostgreSQL gennemførte ti spørgsmål med **Klassisk** og ti med **Hastighedsbonus**. En gyldig rumkode med omgivende mellemrum virkede i Klassisk, og en ren kode virkede i Hastighedsbonus. En forkert kode viste den eksisterende danske fejlbesked. Prøverne dækkede progression, feedback, pointtavle, slutstilling og værtsknappernes tekster efter genbrug af den fælles kontrol af rundedata.

## Afgrænsninger

- Databaseopgraderingen er verificeret fra `e031ae1` med oprettede spil, deltagere og registrerede point. Datamængder og eventuelle særtilfælde fra en produktionsdatabase indgår ikke.
- Fristprøven brugte et faktisk svar cirka 650 ms før fristen. Punktet præcis ved 30.000 ms og afrundingsgrænserne er dækket i pointtesten. Der blev ikke forsøgt at levere en netværkspakke på det præcise millisekund.
- Browserprøverne brugte Edge med emulerede dimensioner og lokale testspørgsmål. Fysiske telefoner, andre browsere, registrerede brugeres fulde multiplayerforløb og længerevarende belastning indgår ikke. Autorisation og registrerede brugere er delvist dækket af den automatiserede suite.
- Det tavse brud er afprøvet med et lokalt TCP-filter, der kasserer trafikken uden at sende et lukkesignal. Den samtidige optagelse i QA-S1 er beskrevet med sin egen gentest.

## Vurdering for version 1.0

Begge pointmodeller og det normale spilforløb blev tidligere gennemført til slut, og singleplayer-regressionen samt databaseopgraderingen bestod. QA-01, QA-02, QA-04, QA-S2 og QA-S4 er rettet og gentestet. Rettelsen af QA-04 er også verificeret som løsning på QA-S1. QA-03 og QA-S3 vedrørte den indbyggede klient, som er udfaset i R01. Der blev ikke reproduceret nogen kritisk fejl.
