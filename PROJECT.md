# BornQuiz – Project Specification

## 1. Vision

BornQuiz er en dansk quizapplikation med fokus på underholdning, almen viden og socialt samvær med venner og familie.

Applikationens primære styrker skal være:
- Et stort udvalg af danske kvalitetsspørgsmål.
- Fleksibelt valg af kategorier og sværhedsgrader.
- Singleplayer og multiplayer.
- En intuitiv, mobilvenlig brugeroplevelse.
- Et professionelt visuelt udtryk.

Projektet er samtidig et portfolio- og eksamensprojekt på datamatikeruddannelsen.

## 2. Technology stack

### Frontend
- JavaScript
- React
- Vite
- React Router
- CSS Modules

### Backend
- Java
- Maven
- Javalin
- Hibernate/JPA
- PostgreSQL
- REST API
- WebSockets
- JWT

Frontend og backend ligger i separate Git-repositories, men er tilgængelige i samme VS Code-workspace.

## 3. Development phases

Udviklingen følger fem overordnede faser:

1. Funktionalitet
2. Stabilitet og kvalitetssikring
3. Grafisk design og visuel implementering
4. Generering, faktakontrol og import af danske quizspørgsmål
5. Afsluttende kvalitetssikring og finpudsning

Udviklingen er iterativ. Designbeslutninger kan revideres på baggrund af praktisk afprøvning og brugeroplevelse.

## 4. User accounts

- Brugeren kan spille som gæst eller registreret bruger.
- Begge brugertyper har adgang til samme spilfunktionalitet.
- Registrering kræver e-mail, adgangskode og visningsnavn.
- Login foretages med e-mail og adgangskode.
- Registrerede brugeres visningsnavn genbruges automatisk.
- Allerede indloggede brugere springer brugervalget over.
- Personlig statistik og spilhistorik er ikke en del af version 1.

## 5. Quiz configuration

Hver indstilling har sit eget skærmbillede.

- Næste og den afsluttende knap er deaktiveret, indtil de nødvendige valg er foretaget.
- Brugerens valg bevares ved navigation frem og tilbage mellem trinnene. Standardvalgene anvendes kun, når en ny quizkonfiguration åbnes.

### Step 1 – Game mode
- Singleplayer er forudvalgt. Brugeren kan skifte til multiplayer.
- I singleplayer vises intet spillernavnsfelt. Registrerede brugeres visningsnavn anvendes automatisk. For gæster sender frontenden navnet "Gæst" for at opfylde API'ets navnekrav.
- I multiplayer angiver gæster deres spillernavn, og registrerede brugeres visningsnavn anvendes automatisk.

### Step 2 – Number of questions
- 5, 10, 15 eller 20 spørgsmål.
- Brugeren skal vælge ét antal. Intet antal er forudvalgt.

### Step 3 – Difficulty
Fem sværhedsgrader:

| Difficulty | Points |
|---|---:|
| Meget let | 1 |
| Let | 2 |
| Middel | 3 |
| Svær | 4 |
| Meget svær | 5 |

- Brugeren kan vælge én, flere eller alle sværhedsgrader.
- Ingen sværhedsgrader er forudvalgt. Mindst én skal vælges.

### Step 4 – Categories
- Brugeren skal vælge mindst én kategori og kan vælge flere eller alle.
- Ingen kategorier er forudvalgt.
- Kategorier er en central del af applikationens identitet.

## 6. Question selection

- Spørgsmål fordeles så ligeligt som muligt mellem valgte kategorier.
- Spørgsmål fordeles så ligeligt som muligt mellem valgte sværhedsgrader.
- Overskydende spørgsmål fordeles tilfældigt.
- Spørgsmålenes endelige rækkefølge blandes tilfældigt.
- Samme spørgsmål må ikke forekomme flere gange i samme quiz.
- Spørgsmålsudvælgelsen håndteres af backenden.

## 7. General game mechanics

- Svaret låses ved første klik.
- Et afgivet svar kan ikke ændres.
- Korrekte svar giver point baseret på spørgsmålets sværhedsgrad.
- Forkerte svar og ubesvarede spørgsmål giver nul point.
- Feedback vises på spørgsmålsskærmen, hvor spørgsmålet og svarmulighederne bevarer deres placering. Det korrekte svar markeres grønt med et flueben, og spillerens eventuelle forkerte svar markeres rødt med et kryds. Øvrige svar er nedtonede.
- Under svarene vises **Korrekt!** med optjente point ved et rigtigt svar eller **Forkert!** ved et forkert eller ubesvaret spørgsmål. Derefter vises den relevante fortsætknap eller en ventetekst for multiplayerdeltagere.
- Backenden er autoritativ for pointberegning, svarvalidering og spiltilstand.

## 8. Singleplayer

- Ingen tidsbegrænsning.
- Spilleren styrer selv progressionen.
- Egne samlede point vises løbende.
- Efter sidste spørgsmål vises en endelig resultatskærm.

## 9. Multiplayer

### Lobby
- Dynamisk lobby med minimum 2 og maksimum 10 spillere inklusive værten.
- Værten angiver ikke spillerantallet på forhånd.
- Deltagere tilslutter sig via en rumkode.
- Deltagerlisten opdateres dynamisk.
- Kun værten kan starte quizzen.
- Nye deltagere kan ikke tilslutte sig efter spilstart.

### Gameplay
- Når værten starter multiplayerquizzen, sender serveren nedtællingen 5 → 4 → 3 → 2 → 1 til alle deltagere. Hvert tal vises i ét sekund og skaleres ned på en mørk skærm. Serveren sender første spørgsmål og starter svartiden efter nedtællingen.
- Hvert multiplayerspørgsmål har en serverstyret svarfrist på 30 sekunder. Klienterne synkroniserer nedtællingen med serveren. React-klienten viser resterende sekunder og en glidende tidsbjælke over spørgsmålet. Begge er grønne ved mindst 50 %, orange fra 20 % til under 50 % og røde ved under 20 %. Timeren skjules under feedback.
- Alle deltagere modtager samme spørgsmål. Under feedback er ventemeddelelsen om registreret svar skjult.
- Svaret låses ved første klik.
- Korrekt svar afsløres automatisk, når alle aktive deltagere har svaret, eller tiden er udløbet.
- Optjente point for det enkelte spørgsmål vises.
- Samlede point og placeringer vises ikke løbende.
- Værten styrer progressionen efter hvert spørgsmål.
- Ingen automatisk overgang til næste spørgsmål.

### Leaderboard
- Efter feedback på hvert femte spørgsmål kan værten åbne pointtavlen for alle.
- Pointtavlen viser alle spillere sorteret efter samlet pointtal.
- Kun værten ser **Fortsæt quizzen**. De øvrige spillere ser en ventetekst. Pointtavlen har ingen tidsbegrænsning.
- Efter sidste spørgsmål vises kun den endelige pointtavle frem for en ekstra midlertidig pointtavle.
- Ved pointlighed deles placeringen. Hvis to spillere deler andenpladsen, får den næste spiller fjerdepladsen.
- Ingen afgørende ekstraspørgsmål.

## 10. Interruption and disconnection

Tilsigtede og utilsigtede afbrydelser har samme konsekvens, men forskellig brugerfeedback.

- Appens afbrydelsesknap kræver en bekræftelsesdialog.
- Utilsigtet afbrydelse håndteres, når forbindelsen konstateres tabt, med en relevant fejlbesked.
- Singleplayer: Efter bekræftet afbrydelse sendes spilleren til startsiden. Ved forbindelsestab vises en fejlbesked med en knap til startsiden.
- Singleplayer: Browserens Tilbage og Frem følger den normale historik uden bekræftelsesdialog. Når intern browsernavigation forlader en aktiv quiz, eller siden genindlæses, afbrydes quizzen.
- Singleplayer: Ved genindlæsning af en aktiv quiz eller tilbagevenden til den afbrudte quiz via historikken vises en afbrydelsesbesked med en knap til startsiden. Afbrudte quizzer kan ikke genoptages.
- Multiplayer-deltager: Spilleren fjernes, og quizzen fortsætter for de øvrige.
- Multiplayer-vært: Quizzen afsluttes for alle deltagere.
- Tilsvarende regler gælder i lobbyen.
- Ingen automatisk genforbindelse i version 1.
- Ingen automatisk overdragelse af værtsrollen.

Ingen deltagere må efterlades i en fastlåst spiltilstand.

## 11. Quiz completion

- Efter afsluttet quiz kan brugeren returnere til startsiden.
- Nye quizzer konfigureres fra bunden.
- Nye multiplayerquizzer får et nyt rum og en ny rumkode.
- Ingen automatisk genbrug af deltagere eller tidligere quizindstillinger.

## 12. UI and architecture

- Mobile-first og responsivt design.
- Genanvendelige React-komponenter.
- Adskillelse mellem sidekomponenter, UI-komponenter og forretningslogik.
- Overskuelig routing og navigation.
- Dansk brugergrænseflade.
- Minimal styling i den funktionelle implementeringsfase.
- Visuel identitet, farver, typografi og animationer fastlægges i designfasen.

## 13. Pending decisions

Følgende beslutninger er endnu ikke endeligt fastlagt:

- Timerens konkrete varighed.
- Opbevaring og genbrug af gæstenavn.
- Øvrig navigationsadfærd uden for den aftalte singleplayerafbrydelse.
- Detaljeret routing- og komponentstruktur.
- Håndtering af utilstrækkeligt antal spørgsmål i valgte kategori- og sværhedsgradskombinationer.

## 14. Future extensions

Følgende funktioner er ikke omfattet af den nuværende implementering:

- Valgfri hastighedsbonus for hurtige, korrekte svar.
- Personlig spilhistorik.
- Personlig statistik.
- Personlige rekorder.
- Automatisk genforbindelse.
- Automatisk overdragelse af værtsrollen.
- Genbrug af multiplayerlobbyer.

## 15. PWA

BornQuiz skal til sidst kunne installeres som en Progressive Web App uden distribution gennem appbutikker.

PWA implementeres først, når den øvrige applikation er færdig.

## 16. Scope

Denne specifikation beskriver det ønskede slutprodukt, ikke nødvendigvis den nuværende implementering.

Funktionalitet skal implementeres trinvist efter konkrete instruktioner. Specifikationen er ikke i sig selv en tilladelse til at implementere alle beskrevne funktioner.
