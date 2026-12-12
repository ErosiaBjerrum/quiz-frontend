# BornQuiz frontend

Start Java-backendens delte `Main`-konfiguration i IntelliJ med lokal PostgreSQL. Backendens API kører på port `7070`. Kør derefter `npm ci` ved installation og `npm run dev` i dette projekt. Åbn BornQuiz via Vite på port `5173`. `GET http://localhost:7070/categories` kan bruges til at kontrollere API- og databaseforbindelsen.

React er BornQuiz' brugerflade. Quizopsætningen sender kategorier og sværhedsgrader som lister, og backenden vælger spørgsmålene.

## React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
