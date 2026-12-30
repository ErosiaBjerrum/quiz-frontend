# BornQuiz

[Spil BornQuiz](https://quiz.bybjerrum.dk/) · [Java-backend på GitHub](https://github.com/ErosiaBjerrum/Quiz)

BornQuiz er en dansk quiz, hvor du kan spille alene, alle mod alle eller på hold. Under **Ny quiz** vælger du kategorier, sværhedsgrader og antal spørgsmål. Har du fået en firecifret rumkode fra værten, kan du indtaste den under **Deltag**.

Du kan spille som gæst eller logge ind. Administratorer kan desuden oprette, redigere og importere spørgsmål.

Frontenden er bygget med React, React Router, CSS Modules og Vite. Login og quizopsætning foregår via et REST-API. I multiplayer holder en WebSocket-forbindelse spillerne synkroniseret.

## Kør lokalt

Brug frontendens `exam`-gren. Du skal have Node.js og npm installeret. Projektets GitHub Actions bruger Node.js 26.

1. Start Java-backenden med PostgreSQL. Tjek, at [quizindstillingerne](http://localhost:7070/quizzes/options) viser kategorier og antal spørgsmål.
2. Opret eller opdatér `.env.development` ved siden af `package.json` med disse værdier.

   ```dotenv
   VITE_API_URL=http://localhost:7070
   VITE_WS_URL=ws://localhost:7070
   ```

3. Kør følgende i frontendmappen.

   ```bash
   npm ci
   npm run dev
   ```

4. Åbn [http://localhost:5173](http://localhost:5173).

Google-login er valgfrit ved lokal udvikling. Det kræver samme klient-id i frontendens `VITE_GOOGLE_CLIENT_ID` og backendens `GOOGLE_CLIENT_ID`.

## Test og build

```bash
npm test
npm run lint
npm run build
```
