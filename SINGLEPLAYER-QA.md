# BornQuiz – kvalitetssikring af singleplayer

10. december 2026

## Sessionsejerskab og adgangskontrol · 11. december 2026

| Alvorlighed | Fund i den tidligere kode | Rettelse |
|---|---|---|
| Høj | Singleplayerens spørgsmål, status og svarkald slog sessionen op via sessions-ID uden kontrol af ejerskab. Det kunne udlevere en anden spillers quizdata og ændre point, fremdrift eller slutstatus. | Backenden udsteder det eksisterende, tilfældige deltagertoken ved oprettelse og kræver det i `X-Quiz-Token` på alle tre ruter. Ved svar gentages kontrollen under den eksisterende databaselås, før spillet ændres. Ruterne accepterer kun singleplayersessioner. |
| Middel | Multiplayerrummets deltagerliste og WebSocket-udsendelser var åbne uden medlemskontrol. De fælles HTTP-læseruter kunne også udlevere multiplayerdata. | Deltagerlisten kræver et token fra rummet. WebSocket modtager tokenet i den første besked, validerer medlemskabet og svarer med `READY`, før forbindelsen får rumdata. Spilkommandoer bruger forbindelsens deltageridentitet, og serveren håndhæver fortsat værtsrollen ved start og progression. |

Både React-klienten og klienten, som Javalin serverer, holder deltagertokenet i hukommelsen. Det sendes i en HTTP-header eller i WebSocket-forbindelsens første besked. Svar med deltagertokens og beskyttede quizdata bruger `Cache-Control: no-store`. Kun den klient, der opretter eller tilslutter sig, får sit deltagertoken. Samme regel gælder for gæster og indloggede. Kontoens JWT bruges til kontoadgang.

Førtilstanden blev fastlagt ved statisk kodegennemgang. Regressionstestene er skrevet til den rettede kontrakt. De kontrollerer afvisning af manglende, ugyldige og fremmede deltagertokens samt uændrede point, fremdrift og spiltilstand ved afvisning. WebSocket-testen kontrollerer også, at en forbindelse uden medlemskab ikke modtager rumdata under et aktivt spil.

| Kontrol efter rettelsen | Resultat |
|---|---|
| Backend-testsuiten med JDK 25 og en separat PostgreSQL-testcontainer | 34 af 34 projekttests bestod. Dækningen omfattede tokenafvisninger, værtens beføjelser, gyldige singleplayer- og multiplayerforløb samt H1-testene med samtidige svar. |
| Frontend-testsuiten | 37 af 37 tests bestod, inklusive tidsgrænser og afbrudte kald (H2), validering af spørgsmålsdata (H3) og afvisning af svar ved manglende adgang. |
| ESLint, Vite-produktionsbuild og Maven-build | Alle bestod. |
| Edge mod en isoleret backend og testdatabase | Singleplayer fra start til resultat bestod i React både som gæst og med login samt i den indbyggede klient som gæst. Et fælles multiplayerspil med en indlogget React-vært og en gæst i den indbyggede klient gennemførte lobby, fem spørgsmål, feedback og slutscore. |

**Dialogtekst.** Singleplayerens titel er `Afbryd quiz?`. Testen kræver denne ordlyd og kontrollerer fortsat beskrivelse, begge valg og dialogens tilgængelighed. Multiplayerens særskilte titler er bevaret.

**Indbygget klient.** Browserprøven viste, at et gyldigt svar blev gemt, men fik HTTP 400 sammen med den korrekte feedback, når den lokale browsers egen origin ikke stod på Javalins CORS-liste. Svarruten sætter nu HTTP 200 efter et gyldigt svar. Deltagerkontrollen og CORS-listen er bevaret.

**Resterende forhold.** Rumkoden fungerer fortsat som invitation til lobbyen. Backenden har ingen begrænsning af gentagne forsøg på at tilslutte sig med en rumkode. Kontoens JWT-udløb og oprydning af afbrudte singleplayersessioner står fortsat under M3 og M4.

## Samlet vurdering

**Singleplayer er funktionelt godkendt den 11. december 2026.** H1, H2, H3, M1 og M2 er rettet og verificeret. Godkendelsen gælder den afprøvede arbejdsudgave, som inkluderer de lokale M1-ændringer.

- Afsluttende prøve i Edge med React-produktionsbuildet, den faktiske Javalin-backend og en separat PostgreSQL-testcontainer. En gæst og en nyregistreret, indlogget spiller gennemførte hver en quiz med fem unikke spørgsmål. Prøven dækkede rigtige og forkerte svar, progression og slutresultat. Genindlæsning på spørgsmål 2, Tilbage/Frem, afbrydelsesdialogen og start af en ny quiz bestod også.
- 34 backendtests og Maven-buildet samt 43 frontendtests, ESLint og Vites produktionsbuild bestod ved singleplayergodkendelsen.
- M3 om udløbet JWT, M4 om oprydning af afbrudte serversessioner og M5 om den aftalte kontomodel er bevidst udskudt og indgår som kendte begrænsninger. Afbrudte spil kan ikke genoptages efter den aftalte adfærd.

## Status efter rettelser

### H1 – Dobbeltbesvarelse og inkonsistent feedback

- **Rettet og verificeret.** Svarmulighederne forblev klikbare, mens svarkaldet kørte. Samtidige requests kunne læse samme spørgsmålsindeks, fordi point og fremdrift blev gemt separat.
- Ved første klik låser frontenden svaret og deaktiverer alle svarmuligheder. Backenden låser sessionen i PostgreSQL og validerer svaret, gemmer point og opdaterer fremdrift i samme transaktion.
- To automatiserede backendtests med samtidige ens og forskellige svar bestod. De kontrollerede, at kun ét svar blev accepteret, og at point, fremdrift og slutresultat stemte med det accepterede svar. Fysiske museklik blev verificeret ved H1-rettelsen. Efter H3 viste Edge igen ét svarkald og korrekt score ved hurtige klik på samme svar og på forskellige svar i begge rækkefølger.
- Et afvist dubletkald kan ikke ændre quizzen. Særskilte regressionstests bekræfter, at singleplayer afviser fremmede deltagertokens uden at ændre point eller fremdrift.

### H2 – Forbindelsestab under besvarelse

- **Rettet og verificeret.** Et svarkald kunne fejle ved forbindelsestab uden en besked i brugerfladen, og et kald uden respons havde ingen tidsgrænse.
- Netværksfejl og timeout giver en dansk afbrydelsesbesked med **Til forsiden**. Frontenden afbryder svarkaldet efter 10 sekunder. Den sender ikke svaret igen.
- Fem automatiserede tests af svarkaldet bestod. I Edge blev svarkaldet blokeret eller holdt tilbage før og efter serverens behandling. I begge timeouttests kom afbrydelsesvisningen efter cirka 10 sekunder. Da serveren allerede havde gemt svaret, viste serverstatus ét registreret svar og ét point, mens klienten aldrig modtog responsen. Der blev sendt ét svarkald i hvert forløb, og en ny quiz startede med nul point på spørgsmål 1.
- Et serverregistreret svar bevares ved afbrydelse. Oprydning af den efterladte server-session hører under M4.

### H3 – Ugyldige eller mangelfulde spørgsmålsresponser

- **Rettet og verificeret.** Et vellykket HTTP-svar blev tidligere anvendt som spørgsmål uden kontrol af indholdet. En manglende svarliste udløste en renderfejl og tømte appfladen.
- Singleplayer kontrollerer id, spørgsmålstekst, kendt sværhedsgrad og svar med gyldige, unikke id'er og udfyldt tekst. Ved fejl i data, JSON, HTTP eller timeout vises den genbrugte afbrydelsesskærm med **Til forsiden**. En lokal React Error Boundary beskytter spørgsmålsskærmen mod uventede renderfejl.
- Fem automatiserede tests for spørgsmålsdata og afbrydelsesvisningen bestod. I Edge viste både det oprindelige HTTP 200-svar med `{}` og øvrige mangelfulde svar afbrydelsesskærmen. Dækningen omfattede første og næste spørgsmål, tom respons, ugyldig JSON, manglende og tom svarliste, forkerte datatyper samt HTTP 404 og 503. Ved en særskilt fremprovokeret renderfejl viste Error Boundary sin fejlbesked, og **Til forsiden** virkede.
- Valideringen dækker singleplayerens HTTP-spørgsmål. Multiplayerens WebSocket-forløb blev regressionstestet med gyldige data.

### M1 – Fejl ved quizstatus og gentagne klik · 11. december 2026

- **Rettet og verificeret.** Første klik låser **Næste spørgsmål** og **Se resultatet** under deres respektive overgange. Status og spørgsmål bruger den samme håndtering af HTTP, JSON, netværksfejl og en timeout på 10 sekunder pr. kald. Status valideres mod den aktuelle quiz og fremdrift. Ved fejl vises den eksisterende afbrydelsesskærm med **Til forsiden**.
- I Edge mod en lokal API-testserver gav HTTP 502 med ugyldig JSON, HTTP 200 med ugyldig JSON eller mangelfulde statusdata, forbindelsestab og timeout alle afbrydelsesvisningen med en fungerende vej til forsiden. To hurtige museklik under forsinket status gav ét statuskald. Knappen forblev låst under både statuskaldet og det efterfølgende spørgsmåls­kald. Browseren gennemførte også et forløb med fem spørgsmål til slutresultatet uden ubehandlede fejl.
- Alle 41 frontendtests, ESLint og Vites produktionsbuild bestod.

### M2 – Browsernavigation under singleplayer · 11. december 2026

- **Rettet og verificeret.** Browserens Tilbage og Frem følger den normale historik. Genindlæsning under spil eller tilbagevenden til en afbrudt quiz viser afbrydelsesskærmen med **Til forsiden**. Appens egen afbrydelsesknap kræver fortsat bekræftelse.
- I Edge mod produktionsbuildet og et lokalt test-API viste genindlæsning under spørgsmål 2 og Frem efter Tilbage fra feedback afbrydelsesskærmen uden API-kald til genoptagelse. **Bliv** bevarede spørgsmålet, og **Afbryd quiz** førte til forsiden. En gennemført quiz fjernede URL-markøren, så genindlæsning fra resultatet åbnede konfigurationen. Et forsinket svar på **Start quiz** ændrede ikke siden efter Tilbage.
- Alle 43 frontendtests, ESLint og Vites produktionsbuild bestod. Oprydning af afbrudte sessioner på serveren hører under M4.

### Fælles verifikation efter H3

- Hele frontend-testsuiten bestod med 36 tests. Hele backend-testsuiten bestod med 33 tests. ESLint, Vites produktionsbuild og Mavens backendbuild lykkedes.
- I Edge gennemførte singleplayer et normalt forløb fra spørgsmål 1 til resultat. Multiplayer med tre deltagere bestod, inklusive svarlås, værtsstyring, deltagers afgang og værtens afbrydelse. Udviklingsbuildet viste de tidligere observerede WebSocket-advarsler.

## Arbejdspakke 3C

Singleplayerens oprettelsessvar indeholder første spørgsmål og fremdrift. **Næste spørgsmål** henter én ny runde. Sidste svarkvittering indeholder samlet score og maksimumpoint, så **Se resultatet** kan vise resultatet direkte. For en quiz med fem spørgsmål går det fra 16 til 10 spilrelaterede REST-kald. Antallet af rigtige svar tælles lokalt ud fra de modtagne kvitteringer. Se [API-kontrakten](../Quiz/README.md#example-start-a-quiz).

Samme timeout og JSON-læsning bruges til alle tre spilhandlinger. Et svar, der ikke kan bekræftes, afbryder quizzen med **Til forsiden** og sendes ikke igen. Almindelige datafejl håndteres i spilforløbet. Den særskilte fallback ved en intern renderfejl er udfaset.

Alle 51 backendtests bestod i én Maven-kørsel. Alle 46 frontendtests, ESLint, Vite-build og backendens JAR-build bestod.

Seks lokale prøver bestod i headless Edge mod Javalin og isoleret PostgreSQL:

| Prøve | Observeret resultat |
|---|---|
| Singleplayer med hurtige klik | Første spørgsmål kom med oprettelsen. Fem spørgsmål gav tre af fem rigtige og seks af ti point. Hurtige klik gav ét kald pr. svar eller spørgsmåls­skift. Der blev målt ét oprettelseskald, fem svarkald, fire læsekald og nul statuskald. |
| Bekræftet afbrydelse | **Bliv** bevarede spørgsmålet og førte fokus tilbage til **Forlad quiz**. **Afbryd quiz** førte til forsiden. |
| Tilbage, Frem og genindlæsning | Tilbage førte til forrige side. Frem og genindlæsning af en aktiv quiz viste afbrydelsen uden genoptagelseskald. |
| Svarkald med fejl | Brud midt i svaroverførslen, 10 sekunders timeout og ulæselig JSON efter et gemt svar viste afbrydelsen. Der blev målt ét svarkald i hver prøve. |
| Mangelfuldt spørgsmål | Et spørgsmål uden svarmuligheder viste afbrydelsen og en fungerende vej til forsiden. |
| Multiplayer | To spillere gennemførte fem spørgsmål og delte førstepladsen med ti point hver. |

Der var ingen ufangede browserfejl i den endelige kørsel.

## Arbejdspakke 5A

Svarkvitteringen leverer den næste runde i `nextRound`, mens feedbacken stadig gælder det aktuelle spørgsmål. **Næste spørgsmål** viser den modtagne runde, og den sidste svarkvittering bestemmer knapteksten **Se resultatet**. Backenden klargør svarkvitteringen i samme transaktion som ændringen af score og fremdrift. [API-kontrakten](../Quiz/README.md#example-submit-an-answer)

Headless Edge mod lokal Javalin og isoleret PostgreSQL gennemførte fem spørgsmål med fire rigtige svar. Prøven registrerede præcis seks spilrelaterede REST-kald, selv med hurtige gentagne klik på svar og fortsæt. Score og resultatskærmens antal rigtige stemte. Den næste runde havde svarmuligheder med id og tekst, og den kom først til syne efter klik på fortsæt.

Et forbindelsestab før serverens behandling og ulæselig JSON efter et gemt svar gav begge den kontrollerede afbrydelsesbesked med retur til forsiden. Der blev kun sendt ét svarkald i hvert forløb. Serverstatus viste henholdsvis nul og ét registreret svar. Det separate GET-kald viste runde 2 efter det gemte svar.

En backendtest fremprovokerede en fejl under klargøringen af runde 2 efter et korrekt svar. Både score og fremdrift stod fortsat på nul.

## Testgrundlag for den oprindelige gennemgang

- Der blev ikke reproduceret en kritisk fejl ved den oprindelige gennemgang.
- Edge kørte mod den faktiske Javalin-backend og en separat PostgreSQL-testcontainer. Spørgsmålsbanken indeholdt et balanceret testdatasæt, en kategori med kun to spørgsmål og en kategori med lange tekster. Point, svarvalidering, indstillinger og resultater kom fra backenden.
- HTTP blev ført gennem en lokal QA-proxy. Kontrollerede forsinkelser og ugyldige svar blev kun indført i særskilte robusthedstests. Ved testen af forbindelsestab blokerede browseren det faktiske svarkald.
- Browseren blev også kørt mod et produktionsbuild konfigureret til testbackenden. Den eksisterende lokale backend, dens database og produktionsmiljøet indgik ikke i testen.

## Faktisk udførte tests

### Singleplayer og kontoadgang

| Område | Resultat | Observation |
|---|---|---|
| Gæsteadgang, registrering, login og logout | Bestået | En gæst kunne starte. En ny brugerkonto blev oprettet, forkert kodeord gav HTTP 401, og korrekt kodeord loggede ind. Efter logout blev brugervalget vist igen. Kravene til registreringsfelter afviger fra specifikationen, se M5. |
| Validering af token og adgang til beskyttet API | Bestået på backend | Gyldigt token gav HTTP 200 på `/auth/me`. Manglende, ugyldigt og udløbet token gav HTTP 401. Spørgsmålsimport gav 401 uden login og 403 for en almindelig bruger. Frontendens håndtering af tokenudløb fejlede, se M3. |
| Standardvalg og validering i konfigurationen | Bestået | Singleplayer var forudvalgt uden navnefelt. Antal, sværhedsgrad og kategori var tomme. De relevante knapper var deaktiverede, indtil valgene var gyldige. Skift til multiplayer viste navnekravet, og et navn bestående af mellemrum blev afvist. |
| Tilbage mellem konfigurationstrinnene | Bestået | Spiltype, antal, valgte sværhedsgrader og valgte kategorier blev bevaret efter tilbage- og fremnavigation i formularen. |
| Antal, sværhedsgrader og kategorier | Bestået | Quizzer med 5, 10, 15 og 20 spørgsmål blev gennemført. Der blev spillet med én, flere og alle sværhedsgrader samt én, flere og alle kategorier. Vælg alle og Fravælg alle virkede. |
| Balancering og unikke spørgsmål | Bestået | Ved 20 spørgsmål med to lige store kategorier blev der valgt 10 fra hver kategori og 4 på hvert af de fem sværhedsniveauer. Ved 15 spørgsmål med fire kategorier og begrænset udbud blev fordelingen 5, 5, 3 og 2, med 3 spørgsmål pr. sværhedsniveau. Ingen gentagne spørgsmåls-ID'er blev observeret i de gennemførte quizzer. |
| For få tilgængelige spørgsmål | Bestået | Backend returnerede HTTP 400. Brugerfladen forklarede, at der var for få spørgsmål. Ændring af kategori gjorde det muligt at starte. |
| Spørgsmål, svar, sværhedsikoner og feedback | Bestået ved normale klik | Svarene i brugerfladen svarede til API-dataene. Alle fem ikoner blev indlæst med den forventede billedforskydning. Rigtigt og forkert svar viste forventet feedback. Pointene fulgte sværhedsgraden, og statuslinjen fulgte spørgsmålsnummeret på begge skærme. |
| Seks resultattitler, illustrationer og grænser | Bestået | De præcise grænser blev testet med 0, 1, 2, 3, 4 og 5 af 5 mulige point. Testene lige under grænserne brugte 5, 11, 17, 23 og 29 af 30 point. Alle seks SVG'er blev indlæst. Resultatlinjen svarede til den uafrundede pointandel, og antallet af rigtige svar stemte. |
| Forlad quiz, afslutning og ny quiz | Bestået i brugerfladen | Bliv bevarede det åbne spørgsmål. Afbryd quiz og Til forsiden på slutskærmen førte hjem. En ny quiz fik et nyt sessions-ID, tomme konfigurationsvalg, 0 point og spørgsmål 1. Den gamle session forblev uafsluttet i backend efter Forlad quiz, se M4. |
| Layout ved 320, 390, 768 og 1440 px | Bestået i de afprøvede skærme | Konfiguration, langt spørgsmål med lange svar og titlen Det omvandrende leksikon blev kontrolleret. Ingen vandret rulning, overlappende knapper eller afskårne betjeningsmuligheder blev observeret. Den nederste knap kunne rulles frem og rammes. |

De funktionelle browserprøver gennemførte 13 hele quizzer med 115 spørgsmål. En supplerende prøve og produktionsbuildet gennemførte desuden hver sin quiz med 5 spørgsmål.

### Oprindelige fejl og robusthed

| ID | Alvorlighed | Reproduceret observation | Anbefalet rettelse |
|---|---|---|---|
| H1 | Høj | To hurtige museklik kunne sende to svar til samme spørgsmål. Backend accepterede begge med HTTP 200. Ved klik på et korrekt svar fulgt af et forkert viste browseren **Forkert!**, mens serverstatus viste 1 besvaret og 1 optjent point. Det blev også reproduceret med to klik på samme svar. | Lås svarmuligheder ved første klik, mens anmodningen behandles. Håndhæv samme regel atomisk på serveren pr. session og spørgsmål, så en gentagelse ikke kan ændre eller modsige udfaldet. |
| H2 | Høj | Efter blokering af svarendpointet blev spørgsmålet stående uden fejlmeddelelse eller retur til forsiden. Browserkonsollen viste `TypeError: Failed to fetch`. Backend registrerede intet svar. | Håndtér netværksfejl og timeout i svarforløbet. Vis en dansk fejlmeddelelse og følg afbrydelsesreglen i PROJECT.md. |
| H3 | Høj | Et HTTP 200-svar med `{}` fra spørgsmålsendpointet gjorde hele appfladen tom. Konsollen viste en fejl ved `question.answers.map`. | Validér spørgsmålsdata før render. Vis en fejltilstand med mulighed for at komme videre eller tilbage. Tilføj en lokal fejlgrænse som sidste sikkerhedsnet. |
| M1 | Middel | Et statussvar med HTTP 502 og ugyldig JSON efter feedback gav en ubehandlet JSON-fejl i konsollen. Feedbackskærmen viste ingen besked. To fysiske klik på Næste spørgsmål under forsinkelse sendte to statuskald. Begge kald førte til det samme næste spørgsmål. | Rettet og verificeret. Se M1 under Status efter rettelser. |
| M2 | Middel | Browserens Tilbage forlod quizzen uden bekræftelse. Frem åbnede konfigurationen på ny. Genindlæsning under spørgsmål 2 åbnede Spiltype uden besked om den afbrudte quiz. | Rettet og verificeret efter den aftalte adfærd for browsernavigation. Se M2 under Status efter rettelser. |
| M3 | Middel | Med et udløbet testtoken gav backend HTTP 401, mens frontendens Test JWT fortsat viste spilleren som logget på og ikke viste en fejl. | Håndtér 401 som en udløbet session og vis en dansk besked med mulighed for at logge på igen. |
| M4 | Middel | Den gamle singleplayersession stod med `finished: false` efter både bekræftet afbrydelse og genindlæsning. Browseren startede en ny quiz som forventet. | Fastlæg, om afbrudte sessioner skal markeres særskilt eller udløbe, og test oprydningen uden genoptagelse i brugerfladen. |
| M5 | Middel | Registrering og login virkede med brugernavn og adgangskode. Registreringen havde ingen separate felter til e-mail og visningsnavn, og login bad heller ikke om e-mail. Det afviger fra PROJECT.md, afsnit 4. | Afklar kontokontrakten og bring implementering eller specifikation i overensstemmelse med den aftalte model. |
| L1 | Lav | Multiplayerforløbet i udviklingsbuildet skrev tre WebSocket-fejl i browserkonsollen. Serveren loggede også en lukket forbindelse under tilslutning. Det samme spilforløb lykkedes uden observerede konsolfejl i produktionsbuildet. | Undersøg oprydning af en WebSocket, som endnu er på vej til at åbne i udviklingsbuildet. |

Andre robusthedskontroller bestod. Ved et fysisk dobbeltklik på Start quiz under forsinket svar blev der kun sendt ét oprettelseskald. Ugyldig kategori-JSON gav en fejl og fungerende Prøv igen. Da første spørgsmål gav HTTP 502, viste frontenden en fejl, og en ny startanmodning genbrugte den allerede oprettede session og hentede spørgsmålet.

### Automatiserede tests og multiplayer

| Kontrol | Resultat |
|---|---|
| Hele backend-testsuiten på en midlertidig kopi | 31 bestået, 0 fejl og 0 sprunget over |
| Hele frontend-testsuiten | 26 bestået, 0 fejl og 0 sprunget over |
| ESLint og produktionsbuild til midlertidig mappe | Begge bestået |
| Browserprøve af det isolerede produktionsbuild | Singleplayer fra start til resultat bestod. Konfigurationen blev også prøvet ved alle fire bredder. |
| Multiplayerregression i Edge, tre spillere | Lobby, spørgsmålssynkronisering, lås af svar, værtsstyring, deltagers afgang og værtens afbrydelse bestod. Da den ubesvarede deltager forlod quizzen, fik de øvrige feedback med det samme og gik videre. Ved værtens afbrydelse fik den tilbageværende spiller en besked og en vej til forsiden. Forløbet bestod i både udviklings- og produktionsbuild. |

## Oprindelig statisk kodegennemgang

- **Høj potentiel risiko.** Singleplayerens læse- og svarkald bruger et sessions-ID. I de gennemgåede ruter og servicekald fandt jeg ingen kontrol af, at afsenderen ejer den pågældende session. Uautoriseret adgang mellem to singleplayersessioner blev ikke afprøvet. Afklar ejerskab for både gæster og konti, og tilføj en regressionstest for afvisning på tværs af sessioner. Se backendens `QuizRoutes.java:16–18`, `QuizService.java:92`, `QuizService.java:130` og `QuizService.java:180`.
- **H1, mulig årsag.** Frontenden venter på svaret før skift til feedback. Backenden læser fremdriften, gemmer eventuelle point og opdaterer spørgsmålsindekset i separate trin. Det kan forklare, at to samtidige requests begge accepteres. Se frontendens `QuestionScreen.jsx:28` og `QuizFlow.jsx:129` samt backendens `QuizService.java:130–169`.
- **H2 og H3, mulig årsag.** Svar- og statushåndteringen har ingen lokal håndtering af afvist fetch eller JSON-fejl. Spørgsmålsvisningen forventer en `answers`-liste. Se frontendens `QuizFlow.jsx:124–166` og `QuestionScreen.jsx:28`.
- **M3, mulig årsag.** JWT-tjekket logger HTTP-status og svartekst. Ved HTTP 401 ændres brugerstate ikke. Se frontendens `QuizFlow.jsx:23–36`.

## Oprindelige mangler i automatiseret testdækning

1. Tilføj browsertests i CI mod en isoleret backend og PostgreSQL. De eksisterende React-tests kontrollerer primært rendret output, ruter og resultatgrænser. Bevar dækning af registrering, validering, tilbage-navigation, fuldt quizforløb og begge afbrydelsesvalg.
2. Tilføj en backend-integrationstest med samtidige svar på samme spørgsmål, der kontrollerer ét accepteret svar, rigtig score og konsistent feedback. Dobbeltklik på Næste spørgsmål er siden afprøvet i Edge ved M1-rettelsen.
3. Tilføj regressionstest for forbindelsestab, ugyldig JSON, kontraktbrud, tokenudløb og afbrydelse via browsernavigation.
4. Gentag layoutprøverne ved de fire testbredder med lange spørgsmål, svar og resultattitler. Kontrollér både rulning og at den sidste knap faktisk kan betjenes.

## Afgrænsning og oprydning

- Andre browsermotorer, fysiske mobilenheder, længerevarende belastning og indhold fra den eksisterende eller produktionsdatabasen blev ikke testet. Der blev heller ikke gennemført en fuld multiplayersuite for timer og periodiske pointtavler.
- Testservere og browsere blev lukket. Docker viste 0 resterende Testcontainers-containere efter oprydning. Applikationskoden blev ikke ændret, og der blev ikke foretaget commit, push eller deployment.
