# Brugersystem 6A

Arbejdspakken dækker e-mailregistrering, login, vedvarende sessioner, logout og brug af visningsnavn i quizzen. Se [projektspecifikationen](PROJECT.md) for kravene og [backendens API-dokumentation](../Quiz/README.md) for endpoints, sessionsmodel og deploymentkontrol.

## Lokal afprøvning

Start backend og Vite med en isoleret PostgreSQL-database og mindst fem spørgsmål med samme kategori og sværhedsgrad. Åbn `http://localhost:5173`. Brug forskellige browserprofiler til to samtidige brugere, og genbrug den samme profil, når browserlukning og genåbning afprøves.

| Prøve | Forventet resultat |
|---|---|
| Registrér fra oprettelse eller deltagelse | Brugeren logges ind og fortsætter i det valgte flow. |
| Registrér med ugyldige oplysninger, eller log ind med forkert adgangskode | Formularen viser en dansk fejl. Backend validerer også direkte API-kald. |
| Genindlæs og genåbn browseren med samme profil | Brugeren genkendes, og en indlogget bruger springer kontovalget over. |
| Start en quiz med udløbet access-token og en aktiv refresh-session | Appen fornyer sessionen før opsætningskaldet. |
| Log ud og genindlæs | Den aktuelle session er tilbagekaldt. Login i en separat browserprofil virker fortsat. |
| Gennemfør fem spørgsmål som gæst og registreret bruger | Hver singleplayerquiz bruger seks spilrelaterede REST-kald. |
| Spil multiplayer med begge pointmodeller | Gæster og registrerede brugere kan deltage. Ved ens visningsnavne nummererer serveren navnet uden at ændre kontoen. |

Backendens integrationstests bruger kontrollerbar tid til at verificere 15 minutters JWT-udløb, refresh-rotation, 30 dages inaktivitet, 90 dages maksimal sessionslængde og nulstilling af loginbegrænsningen efter 15 minutter.

## Automatiserede kontroller

| Kontrol | Resultat |
|---|---|
| Maven-suiten i isoleret PostgreSQL via Testcontainers | 61 bestod, inklusive administratoradgang, sessioner, navnekollisioner og de eksisterende quiztests. |
| Maven-pakning | JAR-build bestod. |
| Frontendtests | 50 bestod. |
| ESLint og Vite-produktionsbuild | Begge bestod. |

## Gennemførte browserprøver

Edge blev kørt lokalt mod en separat Javalin-instans og en midlertidig PostgreSQL-container. En midlertidig udgave af CORS-konfigurationen tillod frontendens testport 5196, så den eksisterende Vite-server på 5173 kunne fortsætte.

- Registrering gav automatisk login og fortsatte oprettelsen. Login fortsatte i deltagelsesflowet, og forkert adgangskode gav den danske fejlbesked.
- Genindlæsning og genåbning med samme browserprofil gendannede sessionen. Navigation mellem oprettelse og deltagelse sprang kontovalget over.
- Med forskudt testtid fornyede browseren det udløbne access-token før quizopsætningen. Logout blev fulgt af genindlæsning som gæst.
- Singleplayer blev gennemført som gæst og registreret bruger, inklusive registreret bruger med automatisk fornyelse. Hver af de tre gennemførelser brugte seks spilrelaterede REST-kald.
- En registreret bruger oprettede en Hastighedsbonus-lobby i Edge. En anden registreret spiller med samme navn tilsluttede sig via en WebSocket-testklient. Lobbyen viste det afkortede navn med suffikset `(2)`.

Edge-testdriveren holdt op med at svare efter start af multiplayerquizzen, også da modspilleren blev flyttet til en separat WebSocket-testklient. Hele multiplayerforløbet med Hastighedsbonus og browserprøven med Klassisk udestår. Backendens REST-, WebSocket- og pointtests bestod.

## Filer

| Projekt | Ændrede og nye filer |
|---|---|
| Frontend | `PROJECT.md`, `README.md`, `USER-ACCOUNTS-QA.md`, `src/App.jsx`, `src/auth.js`, `src/components/AccountScreen.jsx`, `JoinScreen.jsx`, `QuizConfiguration.jsx`, `QuizFlow.jsx`, `quizData.js`, `test/questionData.test.js`, `test/routing.test.js`. |
| Backend | `README.md`, `security.http`, `test.http`, `ApplicationConfig.java`, `HibernateConfig.java`, `SecurityController.java`, `QuizController.java`, `QuizWebSocketController.java`, `UserDAO.java`, `LoginRequestDTO.java`, `RegisterRequestDTO.java`, `User.java`, `RefreshSession.java`, `SecurityRoutes.java`, `AuthSessions.java`, `LoginAttempts.java`, `TokenService.java`, `QuizService.java`, `SecurityControllerTest.java`, `QuestionControllerTest.java`, `QuizServiceTest.java`, `UserTest.java`. |

`LoginScreen.jsx` og `RegisterScreen.jsx` er erstattet af den fælles formular i `AccountScreen.jsx`.

Arbejdspakkens nettokodeændring, eksklusive tests og dokumentation, er +31 linjer JavaScript, −41 linjer JSX, 0 linjer CSS og +352 linjer Java. Java-differencen mod Git er +351, fordi arbejdsområdet havde én fjernet import ved opgavestart.

## Arbejdspakke 6B – Min profil og kontosletning

Brug samme lokale testopsætning som i 6A. Åbn en ekstra browserprofil for at kontrollere to sessioner på samme konto eller flere spillere i multiplayer.

| Prøve | Forventet resultat |
|---|---|
| Åbn forsiden og `/#/min-profil` som gæst | Forsiden skjuler profillinket, og den direkte adresse sender gæsten tilbage til forsiden. |
| Åbn **Min profil** som indlogget på både computer og mobil | Visningsnavn, e-mailadresse, medlemsdato og loginmetode vises. **Til forsiden** fører tilbage til startsiden. |
| Gem et navn med danske bogstaver og indledende eller afsluttende mellemrum | Backenden trimmer navnet. Profilen, quizopsætningen og fremtidig quizdeltagelse bruger det nye navn med samme login. |
| Gem et navn på 16 tegn, eller send et navn bestående af mellemrum til API'et | Backenden afviser navnet, og det gemte navn bevares. |
| Genstart browseren efter navneændring, og prøv derefter **Log ud** | Profil og navn gendannes fra refresh-sessionen. Efter logout er profilen utilgængelig efter genindlæsning. |
| Åbn slettebekræftelsen, og vælg først **Annuller**, derefter **Slet konto permanent** | Annullering bevarer kontoen. Efter bekræftet sletning viser forsiden en kvittering, og kontoen kan ikke åbnes eller bruges til login. |
| Slet kontoen med en anden aktiv session til samme konto, mens en separat konto også er logget ind | Begge sessioner for den slettede konto bliver afvist ved næste beskyttede kald. Den separate konto kan fortsat spille og forny sin session. |

Sletning bruger et gyldigt access-JWT knyttet til en aktiv session og kræver en separat bekræftelse i brugerfladen. En person med adgang til en allerede godkendt session kan bekræfte sletning. Nyt login ville kræve en ekstra bekræftelsesmekanisme for hver loginmetode og indgår ikke i 6B.

I 6D fjerner kontosletningen den personlige spørgsmålshistorik, visningskvitteringerne og kontolinket fra quizdeltagelser i én transaktion. Deltagelser med kontolink får et entydigt anonymt navn inden for quizzen. Deltagelser fra før 6D har intet kontolink og beholder deres navne.

Start en quiz som registreret bruger, og åbn **Min profil** i en anden fane i samme browserprofil. Slet kontoen fra profilfanen, og færdiggør quizzen i den oprindelige fane. Kontrollér, at resultatet og pointene bevares, at et multiplayerresultat viser det anonyme navn for alle deltagere, og at der hverken er spørgsmålshistorik eller visningskvitteringer for den slettede konto.

### Verificerede kontroller

| Kontrol | Resultat |
|---|---|
| Maven-suiten med isoleret PostgreSQL via Testcontainers | 65 bestod. De 11 sessionstests dækker blandt andet profiladgang, navnevalidering, fortsat login, sletning, tilbagekaldelse og bevarelse af andre konti og quizdata. |
| Maven-pakning, frontendtests, ESLint og Vite-build | JAR og frontend-build bestod. Alle 52 frontendtests og ESLint bestod. |
| `git diff --check` | Bestod i begge repositories. |
| Chrome: profil og login | Gæsteadgang, profilfelter, mobilbredde på 375 px, ugyldigt og gyldigt navn, automatisk fornyelse før navneskift, genstart med bevaret login og logout efterfulgt af genindlæsning. |
| Chrome: quiz | Fem singleplayerspørgsmål og to multiplayerquizzer med to spillere og fem spørgsmål hver. Begge pointmodeller nåede slutstillingen i begge faner. |
| Chrome: kontosletning | Annullering, permanent sletning med kvittering på forsiden, afvist adgang og login efter sletning samt bevaret resultat for den afsluttede singleplayerquiz. |

Chrome-prøverne brugte en isoleret lokal Vite-instans med proxy til en midlertidig Javalin-instans. Backendens CORS-preflight for `PATCH` og `DELETE` blev verificeret særskilt mod den tilladte udviklingsoprindelse.

## Arbejdspakke 6C – Google-login

Start backend mod din isolerede lokale database med `GOOGLE_CLIENT_ID` fra backendens `.env.example`. Start Vite, og åbn `http://localhost:5173`. Frontendens offentlige klient-id kommer fra `.env.development`. Brug din Google-testkonto til den manuelle popup-prøve.

| Prøve | Forventet resultat |
|---|---|
| Vælg Google fra **Opret quiz** første gang | Googles popup åbner, og BornQuiz beder efterfølgende om et visningsnavn. Et navn på 16 tegn afvises. Med et gyldigt navn fortsætter du til oprettelsen. |
| Genstart browseren efter login, åbn **Min profil**, og skift visningsnavn | BornQuiz gendanner login og viser Google som loginmetode. Det nye navn bruges ved kommende quizdeltagelse. |
| Log ud, og vælg derefter Google fra **Deltag i quiz** | BornQuiz beder ikke om et nyt visningsnavn og fortsætter til indtastning af rumkode. Google-kontoen kan fortsat bruges. |
| Forsøg Google-login med samme e-mail som en almindelig BornQuiz-konto | BornQuiz viser en dansk konfliktbesked og bevarer den eksisterende konto. Brug en separat lokal database eller konto efter behov. |
| Slet den lokale BornQuiz-konto fra **Min profil** | BornQuiz viser kvitteringen, og browseren er logget ud af BornQuiz. Google-kontoen påvirkes ikke. |
| Blokér GIS-scriptet i browserens udviklerværktøjer | Gæsteadgang, e-maillogin og almindelig registrering kan stadig bruges. |

### Inden offentlig deployment

- Sæt samme offentlige Web-klient-id som `VITE_GOOGLE_CLIENT_ID` ved frontend-build og `GOOGLE_CLIENT_ID` i backendens runtime. Verificér popup-flowet på den autoriserede HTTPS-oprindelse. Popup med JavaScript-callback kræver ingen redirect-URI.
- Gennemgå Google Auth Platforms branding, supportkontakt, domæner og offentlig privatlivspolitik. Skift den offentlige konfiguration fra Testing til In production, og gennemfør den eventuelle brand- og domæneverifikation, Google viser. Google anbefaler separate projekter til test og produktion. [Google om Sign in with Google i produktion](https://developers.google.com/identity/siwg/best-practices)
- Kontrollér ved behov frontendens CSP og COOP mod Googles popup-krav. [Google Identity Services-opsætning](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

### Lokalt verificeret

- Chrome med en lokal GIS-erstatning gennemførte første login, navnevalidering, gendannelse af BornQuiz-sessionen, profil, logout, efterfølgende login og kontosletning. Oprettelse og deltagelse fortsatte i hver sin oprindelige rute.
- Med Google-scriptet blokeret virkede gæsteflow, e-mailregistrering og e-maillogin.
- Verifier-tests brugte lokalt signerede ID-tokens og et simuleret certifikatendpoint. Det rigtige Google-popupforløb med testkontoen indgår i projektejerens manuelle godkendelse.
- Alle 54 frontendtests og ESLint bestod. Vite-buildet bestod med både standardkonfigurationen og et konfigureret Google-klient-id.
- Alle 72 backendtests og JAR-buildet bestod med en isoleret PostgreSQL-database. `git diff --check` bestod i begge repositories.

## Arbejdspakke 6D – Kontosletning

| Kontrol | Resultat |
|---|---|
| Maven med isoleret PostgreSQL via Testcontainers | 106 tests bestod. Suiten dækker blandt andet kaskadesletning i et migreret skema, rollback ved fejl, sletning af flere konti i samme resultatliste, samtidig quizstart og ventende visningskvitteringer. |
| Frontendtests, ESLint, Vite-build og `git diff --check` | 54 frontendtests bestod. Lint og build bestod. `git diff --check` bestod i begge repositories. |
| Chrome med Vite, Javalin og PostgreSQL | En e-mailbruger gennemførte to singleplayerquizzer med hver fem forskellige spørgsmål. Første quiz gav præcis fem visninger. Sletning fra en anden fane under den anden quiz fjernede historik og kvitteringer, og spilleren gennemførte quizzen. |
| Chrome med Vite, Javalin og PostgreSQL | To gæster gennemførte Klassisk med 10 point hver. Med Hastighedsbonus slettede værten sin e-mailkonto under første spørgsmål, fortsatte som vært og gennemførte quizzen sammen med gæsten. Begge så den samme anonymisering og begge spilleres point. En eksisterende gæst ved navn `Anonym 1` beholdt navnet, og værten fik `Anonym 2`. |

De tre browserforløb brugte de faktiske quiz- og kontofunktioner mod den lokale database. Google-kontoens BornQuiz-forløb indgik i backendsuiten med en simuleret identitetsverifikator. Tokenverifikationen blev testet særskilt med lokalt signerede tokens. Googles eksterne popup indgik ikke i browserprøven.
