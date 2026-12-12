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

Quizopsætningen er delt i trin.

- Næste og den afsluttende knap er deaktiveret, indtil de nødvendige valg er foretaget.
- Brugerens valg bevares ved navigation frem og tilbage mellem trinnene. Standardvalgene anvendes kun, når en ny quizkonfiguration åbnes.

### Step 1 – Game mode
- Singleplayer er forudvalgt. Brugeren kan skifte til multiplayer.
- I singleplayer vises intet spillernavnsfelt. Registrerede brugeres visningsnavn anvendes automatisk. For gæster sender frontenden navnet "Gæst" for at opfylde API'ets navnekrav.
- I multiplayer angiver gæster deres spillernavn. Registrerede brugeres visningsnavn anvendes automatisk, hvis det er gyldigt. Ellers angiver spilleren et navn til quizzen.

### Step 2 – Number of questions
- 5, 10, 15 eller 20 spørgsmål.
- Brugeren skal vælge ét antal. Intet antal er forudvalgt.
- Ved multiplayer vælger værten pointmodel under antallet. **Klassisk** er forvalgt. **Hastighedsbonus** belønner hurtige, korrekte svar. Valget bevares mellem trinnene og fastlægges for hele rummet, når quizzen oprettes.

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
- Under svarene vises **Korrekt!** eller **Forkert!**. Singleplayer viser også optjente point ved et rigtigt svar. Derefter vises den relevante fortsætknap eller en ventetekst for multiplayerdeltagere.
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
- Spillernavne skal være på 1–15 tegn efter fjernelse af indledende og afsluttende mellemrum. Danske bogstaver og mellemrum inde i navnet er tilladt. Navne skal være unikke i rummet uanset store og små bogstaver.
- Deltagerlisten opdateres dynamisk.
- Kun værten kan starte quizzen.
- Nye deltagere kan ikke tilslutte sig efter spilstart.

### Gameplay
- Når værten starter multiplayerquizzen, sender serveren nedtællingen 5 → 4 → 3 → 2 → 1 til alle deltagere. Hvert tal vises i ét sekund og skaleres ned på en mørk skærm. Serveren sender første spørgsmål og starter svartiden efter nedtællingen.
- Hvert multiplayerspørgsmål har en serverstyret svarfrist på 30 sekunder. Klienterne synkroniserer nedtællingen med serveren. React-klienten viser resterende sekunder og en glidende tidsbjælke over spørgsmålet. Begge er grønne ved mindst 50 %, orange fra 20 % til under 50 % og røde ved under 20 %. Timeren skjules under feedback.
- Alle deltagere modtager samme spørgsmål. Under feedback er ventemeddelelsen om registreret svar skjult.
- Svaret låses ved første klik.
- Korrekt svar afsløres automatisk, når alle aktive deltagere har svaret, eller tiden er udløbet.
- Point og placeringer afsløres på pointtavlerne og slutskærmen.
- Værten styrer progressionen efter hvert spørgsmål.
- Ingen automatisk overgang til næste spørgsmål.

### Scoring
- **Klassisk** giver 1–5 point ved korrekt svar efter sværhedsgrad. Svartiden påvirker ikke pointene.
- **Hastighedsbonus** giver 50–100 % af maksimum ved korrekt svar. Fra meget let til meget svær er maksimum henholdsvis 500, 1.000, 1.500, 2.000 og 2.500 point.
- Backenden måler tiden i millisekunder fra spørgsmålets start til modtagelsen af spillerens første gyldige svar. Point beregnes som `Math.round(maxPoints * (1 - elapsedMillis / (2.0 * durationMillis)))`.
- Begge modeller har 30 sekunders svarfrist. Forkerte, manglende og for sent afgivne svar giver 0 point.

### Leaderboard
- Efter feedback på hvert femte spørgsmål kan værten åbne pointtavlen for alle.
- Pointtavlen viser alle spillere sorteret efter samlet pointtal.
- Kun værten ser **Fortsæt quizzen**. De øvrige spillere ser en ventetekst. Pointtavlen har ingen tidsbegrænsning.
- Efter feedback på sidste spørgsmål vælger værten **Se resultatet**. Backenden sender de tilbageværende spilleres samlede point, og alle ser samme slutstilling.
- På alle multiplayerpointtavler svarer hver placering til et forskelligt pointtal. Efter en delt andenplads får det næste lavere pointtal tredjepladsen.
- Slutskærmen viser en pokal over én række pr. spiller med placering, navn og point. Første-, anden- og tredjepladsen markeres med henholdsvis guld, sølv og bronze. Spillere på samme placering får samme medalje. Øvrige placeringer vises med deres nummer.
- Slutskærmens eneste knap er **Til forsiden** med en bredde på 65 %.
- Ingen afgørende ekstraspørgsmål.

## 10. Interruption and disconnection

Tilsigtede og utilsigtede afbrydelser har samme konsekvens, men forskellig brugerfeedback.

- Appens afbrydelsesknap kræver en bekræftelsesdialog.
- Utilsigtet afbrydelse håndteres, når forbindelsen konstateres tabt, med en relevant fejlbesked.
- Singleplayer: Efter bekræftet afbrydelse sendes spilleren til startsiden. Ved forbindelsestab vises en fejlbesked med en knap til startsiden.
- Singleplayer: Browserens Tilbage og Frem følger den normale historik uden bekræftelsesdialog. Når intern browsernavigation forlader en aktiv quiz, eller siden genindlæses, afbrydes quizzen.
- Singleplayer: Ved genindlæsning af en aktiv quiz eller tilbagevenden til den afbrudte quiz via historikken vises en afbrydelsesbesked med en knap til startsiden. Afbrudte quizzer kan ikke genoptages.
- Multiplayer: Serveren fjerner en deltager ved bekræftet afgang eller konstateret forbindelsestab. Hvis mindst to spillere bliver tilbage, fortsætter quizzen.
- Hvis kun værten bliver tilbage, afbryder serveren quizzen og stopper aktive timere. Værten ser **Der er ikke længere nok spillere til at fortsætte quizzen** med knappen **Til forsiden**.
- Hvis værten forlader rummet eller mister forbindelsen, afbryder serveren quizzen for alle og stopper aktive timere.
- De samme regler gælder i lobbyen.
- Ingen automatisk genforbindelse i version 1.
- Ingen automatisk overdragelse af værtsrollen.
- Ingen overgang fra multiplayer til singleplayer ved afbrydelse.

Ingen deltagere må efterlades i en fastlåst spiltilstand.

## 11. Quiz completion

- Efter afsluttet quiz kan brugeren returnere til startsiden.
- Nye quizzer konfigureres fra bunden.
- Nye multiplayerquizzer får et nyt rum og en ny rumkode.
- Ingen automatisk genbrug af deltagere eller tidligere quizindstillinger.

## 12. UI and architecture

### Thin Client, Fat Server

- Backenden har det primære ansvar for forretningslogik, spilregler, pointberegning, sikkerhed og datavalidering.
- Frontenden har ansvar for præsentation, brugerinteraktion, navigation og den nødvendige lokale tilstand. Den bruger serverens resultater frem for at implementere de samme regler selv.
- Placér kompleksitet i backend, når den naturligt hører til serverens ansvar. Mere avanceret backendkode kan bruges, når den har et konkret formål, forbedrer sikkerheden eller gør frontenden enklere. KISS, DRY og YAGNI gælder for begge projekter.

### Frontendens enkelhed og design

Den kommende eksamen omhandler udelukkende frontend efter syv ugers undervisning i grundlæggende frontendudvikling. React- og JavaScript-koden skal derfor være kort, overskuelig og bygget på grundlæggende mønstre, samtidig med at den ønskede funktionalitet bevares. Kodeforståelighed har forrang frem for håndtering af meget usandsynlige fejlscenarier. Bevidste begrænsninger er acceptable, når de gør frontenden væsentligt enklere og bevarer grundlæggende sikkerhed og centrale spilregler.

- Mobile-first og responsivt design.
- Sidekomponenter med tydeligt ansvar og React-komponenter, der kan genbruges på tværs af visninger.
- Overskuelig routing og navigation.
- Dansk brugergrænseflade.
- Minimal styling i den funktionelle implementeringsfase.
- Visuel identitet, farver, typografi og animationer fastlægges i designfasen.

## 13. Pending decisions

Følgende beslutninger er endnu ikke endeligt fastlagt:

- Opbevaring og genbrug af gæstenavn.
- Øvrig navigationsadfærd uden for den aftalte singleplayerafbrydelse.
- Detaljeret routing- og komponentstruktur.
- Håndtering af utilstrækkeligt antal spørgsmål i valgte kategori- og sværhedsgradskombinationer.

## 14. Future extensions

Følgende funktioner er ikke omfattet af den nuværende implementering:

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
