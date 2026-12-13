# BornQuiz frontend

Start Java-backendens delte `Main`-konfiguration i IntelliJ med lokal PostgreSQL. Backendens API kører på port `7070`. Kør derefter `npm ci` ved installation og `npm run dev` i dette projekt. Åbn BornQuiz via Vite på port `5173`. `GET http://localhost:7070/categories` kan bruges til at kontrollere API- og databaseforbindelsen.

React er BornQuiz' brugerflade. Quizopsætningen sender kategorier og sværhedsgrader som lister, og backenden vælger spørgsmålene.

Quizoprettelse og deltagelse bruger samme JSON-kald med 10 sekunders timeout. React vælger danske fejlbeskeder ud fra serverens fejlkoder. Spørgsmålsskærmen viser serverens `basePoints` i singleplayer og bruger `correctAnswerId` til at markere svaret, når feedback kommer. Se [backendens API-kontrakt](../Quiz/README.md#example-start-a-quiz).

Quizopsætningen henter kategorier, når guiden åbnes. Ved fejl kan spilleren vælge **Prøv igen** på kategoritrinnet. Valg bevares, når spilleren går frem og tilbage i guiden.

## Lokale kontroller

Kør `npm test`, `npm run lint` og `npm run build` fra frontendmappen.
