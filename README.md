# BornQuiz frontend

Start Java-backendens delte `Main`-konfiguration i IntelliJ med lokal PostgreSQL. Backendens API kører på port `7070`. Kør derefter `npm ci` ved installation og `npm run dev` i dette projekt. Åbn BornQuiz via Vite på port `5173`. `GET http://localhost:7070/categories` kan bruges til at kontrollere API- og databaseforbindelsen.

Brug `http://localhost:5173` til lokale loginprøver. Login og registrering fortsætter i det valgte oprettelses- eller deltagelsesflow. React gendanner login ved opstart. Access-tokenet ligger i hukommelsen, og browseren sender refresh-cookien til backendens autentificeringsendpoints. Appen fornyer et udløbet access-token før næste quizopsætningskald. Hvis serveren afviser et token, som browseren stadig anser for gyldigt, forsøger appen at forny sessionen én gang.

Indloggede brugere åbner **Min profil** fra forsiden. Her kan de se kontooplysninger, ændre visningsnavn, logge ud eller slette kontoen efter en særskilt bekræftelse. Profilen bruger den fælles loginstatus og samme automatiske sessionsfornyelse som quizopsætningen. Se [lokal afprøvning af 6B](USER-ACCOUNTS-QA.md#arbejdspakke-6b--min-profil-og-kontosletning).

Konti med administratorrollen har **Administration** på forsiden. Her kan de oprette kategorier og spørgsmål, importere en JSON-fil og vedligeholde spørgsmålsbanken. [Implementering og drift](ADMIN-IMPLEMENTATION.md) · [Importformat](QUESTION-IMPORT-FORMAT.md)

Google-knappen vises i brugervalget, når `VITE_GOOGLE_CLIENT_ID` er sat. Udviklingsværdien er angivet i `.env.development`. Sæt samme offentlige klient-id som `GOOGLE_CLIENT_ID` i backendens lokale miljø, og åbn `http://localhost:5173`. Se [lokal afprøvning af 6C](USER-ACCOUNTS-QA.md#arbejdspakke-6c--google-login).

React er BornQuiz' brugerflade. Quizopsætningen sender kategorier og sværhedsgrader som lister, og backenden vælger spørgsmålene.

Quizoprettelse og deltagelse bruger samme JSON-kald med 10 sekunders timeout. React vælger danske fejlbeskeder ud fra serverens fejlkoder. Spørgsmålsskærmen viser serverens `basePoints` i singleplayer og bruger `correctAnswerId` til at markere svaret, når feedback kommer. Se [backendens API-kontrakt](../Quiz/README.md#example-start-a-quiz).

Quizopsætningen henter kategorier, når guiden åbnes. Ved fejl kan spilleren vælge **Prøv igen** på kategoritrinnet. Valg bevares, når spilleren går frem og tilbage i guiden.

## Lokale kontroller

Kør `npm test`, `npm run lint` og `npm run build` fra frontendmappen.
