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
- Flyway Community
- REST API
- WebSockets
- JWT

Frontend og backend ligger i separate Git-repositories, men er tilgængelige i samme VS Code-workspace.

### Databasemigrationer

- Flyway kører med backendens eksisterende PostgreSQL-forbindelse før Hibernate ved normal opstart. Hibernate validerer derefter skemaet.
- Nye databaseændringer tilføjes i backendens `src/main/resources/db/migration/` som `V9__beskrivelse.sql` og derefter med næste ledige versionsnummer. Allerede anvendte migrationsfiler ændres aldrig.
- En tom database opbygges automatisk fra V1. Eksisterende databaser skal kontrolleres og baselines eksplicit én gang. Version 5 svarer til spørgsmålsadministrationen, version 6 til spørgsmålsrækkefølgen og version 7 til genbrug af spillerum. V8 sikrer, at den eksisterende brugerrolleregel også håndhæves i ældre Hibernate-opdaterede skemaer.
- Inden første deployment skal man følge [baseline- og migrationsvejledningen](../Quiz/docs/FLYWAY.md). Fremtidige migrationer prøves på en isoleret database eller kopi. Vedligeholdelsesscripts, der sletter data, køres kun som særskilt godkendte opgaver.

## 3. Development phases

**Funktionelt stop for BornQuiz 1.0.** Fase 3A–3G er godkendt og afsluttet. Regressionen og Anders manuelle Google-prøve er dokumenteret i [QUALITY-REVIEW.md](QUALITY-REVIEW.md#fase-3g--afsluttende-regressionstest). Fase 4 afventer Anders og ChatGPTs drøftelse af den visuelle vision og arbejdsplanen. Driftsopgaverne ligger fortsat i fase 5.

**Godkendt undtagelse.** BornQuiz 1.0 udvides med administration af spørgsmålsbanken før fase 4. Spilregler og øvrige funktionsbeslutninger følger stadig projektets faseplan.

Projektets faseplan er:

1. Fundament og refaktorering (afsluttet og godkendt).
2. Brugersystemet, den sidste større funktionelle udvidelse i version 1.0.
3. Samlet kvalitetssikring (afsluttet og godkendt). Underpunkterne beskriver fasens undersøgelsesområder.
   - Supplerende performancetest af spørgsmålsudvælgelsen med 10.000 spørgsmål og 10 registrerede deltagere i hvert scenarie.
     - Alle spørgsmål er usete.
     - Halvdelen af spørgsmålene er tidligere set.
     - Samtlige spørgsmål er tidligere set.
     - Omfattende og forskelligartet spillerhistorik.
   - Gentagne multiplayerquizzer med samme registrerede deltagere og samme kandidatpulje.
   - Meget hurtig overgang fra en afsluttet quiz til en ny quiz. Kontrollér, hvornår spørgsmålshistorikken fra den afsluttede quiz bliver tilgængelig for den nye udvælgelse.
   - Vurdering af, om bagudkompatibilitet med ældre lobbyer er nødvendig.
4. Æstetik, layout, animationer og visuelle detaljer.
5. Spørgsmålsindhold, mobiloplevelse og deployment. Arbejdet med spørgsmål omfatter generering, faktakontrol og import af danske quizspørgsmål.
   - Planlagte spørgsmålskategorier omfatter **Bornholm** og **Kodning og programmering**.
6. Eksamensforberedelse efter jul.

Udviklingen er iterativ. Designbeslutninger kan revideres på baggrund af praktisk afprøvning og brugeroplevelse.

Brugersystemet gennemføres i denne rækkefølge:

- **6A** – Fælles brugermodel, e-mailregistrering, login, logout og vedvarende login.
- **6B** – Min profil, ændring af visningsnavn og kontosletning.
- **6C** – Google-login.
- **6D** – Personlig spørgsmålshistorik og intelligent spørgsmålsudvælgelse (afsluttet og godkendt).

Hver arbejdspakke skal godkendes og testes særskilt.

## 4. User accounts

### Adgangsformer

- Brugeren kan spille som gæst, registrere sig og logge ind med e-mail og adgangskode eller logge ind med Google.
- Gæster har adgang til alle spilformer, kategorier, sværhedsgrader og pointmodeller. Registrering er frivillig.
- Allerede indloggede brugere springer brugervalget over. Den eneste særlige spilfunktion for registrerede brugere i version 1.0 er intelligent spørgsmålsudvælgelse baseret på personlig spørgsmålshistorik (se afsnit 6).

### Fælles brugermodel

- Begge loginmetoder resulterer i en intern BornQuiz-bruger og bruger BornQuiz' eget JWT-system. Datamodellen skal understøtte begge metoder fra 6A, hvor e-maillogin implementeres først.
- En bruger har et internt bruger-id, en unik e-mailadresse, et visningsnavn, en oprettelsesdato, en rolle og de nødvendige autentificeringsoplysninger. Der indsamles kun nødvendige personoplysninger.
- Adgangskode kræves kun ved e-maillogin. Google-brugere identificeres sikkert med Googles permanente brugeridentifikator.
- De eksisterende brugerkonti er testkonti og behøver ikke bevares. Eventuel sletning under udvikling er begrænset til lokale testkonti og deres direkte afhængigheder.
- E-mail- og Google-brugere har samme funktionalitet, rettigheder og brugeroplevelse efter autentificering. Kun autentificeringen skelner mellem metoderne. Quizmotoren, spørgsmålshistorikken og den øvrige forretningslogik bruger den interne konto uafhængigt af loginmetoden.

### E-mailregistrering

- Formularen indeholder e-mailadresse, visningsnavn, adgangskode og gentagelse af adgangskoden. E-mailadressen skal være gyldig og unik, og de to indtastede adgangskoder skal stemme overens.
- Backenden trimmer e-mailadresser og konverterer dem til små bogstaver ved registrering og login. Databasen håndhæver unikhed.
- Adgangskoden skal have mindst otte tegn uden krav til bestemte tegntyper. Backenden hasher adgangskoden med BCrypt og håndhæver algoritmens inputgrænse uden at ændre eller afkorte adgangskoden.
- Der tillades højst fem mislykkede loginforsøg inden for 15 minutter. Begrænsningen er midlertidig og må ikke let kunne bruges til at låse andre ude af deres konto.
- Efter registrering logges brugeren automatisk ind og fortsætter sit oprindelige flow uden e-mailbekræftelse.

### Visningsnavn

- Visningsnavnet skal have 1–15 tegn efter trimning. Danske bogstaver og interne mellemrum er tilladt.
- Visningsnavne må gerne være ens på tværs af konti. De eksisterende regler om unikke spillernavne i den enkelte multiplayerquiz gælder fortsat (se afsnit 9).
- Visningsnavnet anvendes automatisk, når en registreret bruger spiller, og kan ændres under **Min profil**.
- Google-brugere vælger selv deres visningsnavn ved første login. Navnet fra Google-kontoen sættes ikke automatisk som permanent visningsnavn.

### Vedvarende login

- Brugeren forbliver som standard logget ind efter lukning af browseren og genkendes automatisk ved næste besøg. Loginstatus gælder på tværs af hele hjemmesiden.
- Sessionen skal kunne fornyes automatisk, så længe den er gyldig. Log ud afslutter loginsessionen. Adfærden er den samme for begge loginmetoder.
- BornQuiz udsteder et JWT med en levetid på 15 minutter. Frontenden opbevarer det i Reacts hukommelse. Et refresh-token i en sikker HttpOnly-cookie fornyer sessionen ved behov.
- Refresh-sessioner udløber efter 30 dages inaktivitet. Gyldig fornyelse forlænger inaktivitetsgrænsen. Den absolutte grænse er 90 dage, hvis den kan håndhæves enkelt.
- Log ud tilbagekalder den aktuelle session, inklusive dens allerede udstedte JWT'er. Kontosletning tilbagekalder alle kontoens sessioner.

### Min profil

Registrerede brugere kan åbne **Min profil** fra forsiden. Siden er ens for begge loginmetoder og viser visningsnavn, e-mailadresse, datoen for medlemskab og den anvendte loginmetode. Her kan brugeren ændre sit visningsnavn, slette sin konto og logge ud.

### Kontosletning

- Brugeren skal tydeligt bekræfte sletningen.
- Backenden identificerer brugeren sikkert, sletter person- og autentificeringsoplysninger samt personlig spørgsmålshistorik, anonymiserer tidligere multiplayerresultater og tilbagekalder aktive loginsessioner. Databaseændringerne gennemføres konsistent.
- Multiplayerresultater anonymiseres via det gemte kontolink. Det anonyme navn skal være entydigt inden for resultatlisten, og point og resultat bevares. Tidligere resultater uden kontolink tilskrives ikke en konto ud fra spillernavnet.
- Ved kontosletning under en quiz anonymiseres den aktuelle multiplayerdeltagelse. Det eksisterende deltagertoken kan fortsat bruges til spillet. Efter sletning registreres der ingen nye historikposter for kontoen.
- Frontenden håndterer bekræftelsen, serverkaldet, feedback og den efterfølgende navigation.

### Kontosammenkobling

- Version 1.0 understøtter hverken automatisk eller manuel kontosammenkobling. En e-mailadresse kan kun bruges på én konto.
- Ved konflikt mellem loginmetoder får brugeren en forståelig fejlbesked.
- En ubekræftet e-mailadresse må aldrig bruges som grundlag for automatisk autentificering eller sammenkobling.

## 5. Quiz configuration

Quizopsætningen er delt i trin.

- Næste og den afsluttende knap er deaktiveret, indtil de nødvendige valg er foretaget.
- Brugerens valg bevares ved navigation frem og tilbage mellem trinnene. Standardvalgene anvendes kun, når en ny quizkonfiguration åbnes.

### Step 1 – Game mode
- Singleplayer er forudvalgt. Brugeren kan skifte til multiplayer.
- I singleplayer vises intet spillernavnsfelt. Registrerede brugeres visningsnavn anvendes automatisk. For gæster sender frontenden navnet "Gæst" for at opfylde API'ets navnekrav.
- I multiplayer angiver gæster deres spillernavn. Registrerede brugeres visningsnavn anvendes automatisk. Reglerne om unikke spillernavne i rummet gælder for alle deltagere.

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
- Spørgsmålenes endelige rækkefølge blandes tilfældigt.
- Samme spørgsmål må ikke forekomme flere gange i samme quiz.
- Spørgsmålsudvælgelsen håndteres af backenden.

### Personlig spørgsmålshistorik

- Der gemmes én post pr. kombination af konto og spørgsmål med konto-id, spørgsmåls-id, tidspunkt for seneste visning og samlet antal visninger.
- En registreret brugers visning registreres, når klienten kvitterer for præsentationen, uanset om der afgives svar. Udvælgelse og forhåndslevering tæller først, når spørgsmålet præsenteres. En gentaget kvittering ændrer ikke historikken.
- Manglende eller mislykket kvittering må ikke i sig selv blokere besvarelse eller fortsættelse. Et gyldigt svar fungerer som implicit kvittering for den samme runde.
- Gæster indgår aldrig i historikken eller i den historikbaserede rangering. Registrerede deltagere vægter lige meget. Quizzer uden registrerede deltagere bruger den eksisterende tilfældige, balancerede udvælgelse.

### Rangering og balancering

- For hver registreret deltager er den individuelle belastning `L = 100 × 0,5^(d / 30) × (1 + 0,75 × (n − 1))`, hvor `d` er forløbet tid siden seneste visning målt i døgn med decimaler, og `n` er antal tidligere visninger. For en deltager uden historik for spørgsmålet er `L = 0`.
- Spørgsmålets samlede belastning er `S = 0,30 × max(L) + 0,20 × avg(L) + 0,50 × (max(L) − min(L))`. Alle registrerede deltagere indgår i beregningen, også deltagere med `L = 0`.
- Den eksisterende kategori- og sværhedsbalancering har førsteprioritet. Blandt lige godt balancerede udvalg prioriteres flest spørgsmål, som ingen registreret deltager har set, og derefter laveste samlede `S`. Ved identisk belastning kan valget være tilfældigt. Det endelige udvalg blandes som hidtil.
- Belastningen kan overstige 100. Gentagelser har ingen absolut grænse. Alle justerbare matematiske parametre samles som navngivne konstanter i backendens dedikerede service.
- I 6D blev spørgsmålsudvælgelsen performancetestet med 10.000 spørgsmål og 10 registrerede deltagere. De supplerende scenarier afprøves i fase 3.

### Administration af spørgsmålsbanken

- Kun konti med backendrollen `ADMIN` kan hente administrative data og udføre ændringer. Administratorer har en selvstændig side til manuel oprettelse, JSON-import og redigering af spørgsmålsbanken. Siden bruger en desktop-first-tabel med en mobilvenlig oprettelsesformular.
- Nye og redigerede spørgsmål har dansk redaktionelt indhold, én kategori, én af de fem sværhedsgrader og præcis fire forskellige svar, hvor ét er korrekt. Et billede er valgfrit. Validering og dubletkontrol ligger på serveren.
- Banken understøtter søgning, kombinerede filtre, oprettelsesrækkefølge og sideinddeling på serveren. Deaktivering udelukker spørgsmål fra nye spil. Redigering og hurtige ændringer af sværhedsgrad bevarer de versioner, der allerede er valgt til en quiz, og personlig historik følger spørgsmålet på tværs af versioner.
- AI-generering og faktatjek foregår uden for BornQuiz. Importen validerer og forhåndsviser op til 500 spørgsmål ad gangen. Administratoren kan rette, vælge og importere de gyldige rækker samlet. Ukendte kategorier kræver et eksplicit valg. Importfiler behandles uden et vedvarende kladdesystem. [JSON-format](QUESTION-IMPORT-FORMAT.md)
- OpenTDB er udfaset. Eksisterende spørgsmål og resultater bevares. Godkendte PNG- og JPEG-billeder lagres i PostgreSQL og kan vises i begge spilformer.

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
- Ved sammenfald nummererer backenden automatisk den registrerede brugers navn i rummet, f.eks. Peter (2). Navnet inklusive nummer er højst 15 tegn. Kontoens visningsnavn bevares.
- Deltagerlisten opdateres dynamisk.
- Kun værten kan starte quizzen.
- En brugerkonto må kun have én aktiv deltagelse ad gangen i samme rum. En spiller, der forlader lobbyen, må vende tilbage, så længe quizzen ikke er startet.
- Når quizzen er startet, kan hverken nye eller tidligere deltagere tilslutte sig.

### Gameplay

- Backenden gemmer lobbyens filtervalg og udvælger først spørgsmålene, når værten starter quizzen. Udvælgelsen tager udgangspunkt i de registrerede deltagere, der er optaget og tilsluttet ved start.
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
- Brugersystemets forretningslogik og sikkerhedskritiske validering ligger i Java-backenden. Arbejdet bygger videre på den færdige quizmotor med de ændringer, brugersystemet kræver.

### Frontendens enkelhed og design

Den kommende eksamen omhandler udelukkende frontend efter syv ugers undervisning i grundlæggende frontendudvikling. React- og JavaScript-koden skal derfor være kort, overskuelig og bygget på grundlæggende mønstre, samtidig med at den ønskede funktionalitet bevares. Kodeforståelighed har forrang frem for håndtering af meget usandsynlige fejlscenarier. Bevidste begrænsninger er acceptable, når de gør frontenden væsentligt enklere og bevarer grundlæggende sikkerhed og centrale spilregler.

Brugersystemet skal give relevante kodeeksempler på JWT, autentificering, browserlagring, formularhåndtering og serverkommunikation til frontendeksamen. Pensum må ikke begrænse relevant funktionalitet som Google-login.

- Mobile-first og responsivt design.
- Sidekomponenter med tydeligt ansvar og React-komponenter, der kan genbruges på tværs af visninger.
- Overskuelig routing og navigation.
- Dansk brugergrænseflade.
- Minimal styling i den funktionelle implementeringsfase.
- Visuel identitet, farver, typografi og animationer fastlægges i designfasen.

### Visuel finpudsning og temaer

- De nødvendige CSS-variabler indføres inden designarbejdet. Eksisterende variabler genbruges, hvor de dækker behovet.
- Light mode færdiggøres først. Dark mode og en temaskifteknap implementeres til sidst.
- Temavalget gemmes i `localStorage`.
- Alle skærmbilleder testes i begge temaer.

## 13. Pending decisions

Følgende beslutninger er endnu ikke endeligt fastlagt:

- Opbevaring og genbrug af gæstenavn.
- Øvrig navigationsadfærd uden for den aftalte singleplayerafbrydelse.
- Detaljeret routing- og komponentstruktur.
- Håndtering af utilstrækkeligt antal spørgsmål i valgte kategori- og sværhedsgradskombinationer.

## 14. Future extensions

Følgende funktioner er fravalgt eller udskudt i version 1.0:

- E-mailbekræftelse.
- Glemt adgangskode og skift af adgangskode.
- Skift af e-mailadresse.
- Kontosammenkobling.
- Avatarer.
- Personlig statistik.
- Brugerorienteret spilhistorik.
- Achievements.
- Vennelister.
- Favoritkategorier.
- Personlige rekorder.
- Andre eksterne loginudbydere end Google.
- Automatisk genforbindelse.
- Automatisk overdragelse af værtsrollen.
- Genbrug af multiplayerlobbyer.

Arkitekturen skal kunne udvides senere. Funktionalitet og abstraktioner indføres, når der er et konkret behov.

## 15. PWA

BornQuiz skal til sidst kunne installeres som en Progressive Web App uden distribution gennem appbutikker.

PWA implementeres først, når den øvrige applikation er færdig.

## 16. Scope

Denne specifikation beskriver det ønskede slutprodukt, ikke nødvendigvis den nuværende implementering.

Funktionalitet skal implementeres trinvist efter konkrete instruktioner. Specifikationen er ikke i sig selv en tilladelse til at implementere alle beskrevne funktioner.
