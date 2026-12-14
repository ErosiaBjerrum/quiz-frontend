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
