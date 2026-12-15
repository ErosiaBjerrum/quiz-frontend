# End-to-end-verifikation af spørgsmålshistorik

**10 af 10 quizzer bestod.** Der blev registreret præcis 70 nye visninger. Den højeste observerede tid til synlig historik var 211 ms.

Chrome kørte den faktiske Vite-frontend og Javalin-backend mod en ny PostgreSQL-instans via Testcontainers. Tre e-mailkonti blev oprettet fra browseren. Vites lokale proxy videresendte HTTP og WebSocket til den isolerede backend. Prøven seedede spørgsmål og kontrolleret forhistorik i den isolerede database. Appen udførte selv udvælgelse og registrering af alle nye visninger.

Kontrolberegningen gennemgik alle mulige sæt af fem kandidater. Den minimerede først summen af kvadrerede kategori- og sværhedsantal, så antal gentagelser og til sidst samlet belastning efter PROJECT.md. ID'er står i den rækkefølge, browseren viste dem. Rækkefølgen indgår ikke i optimeringskontrollen.

| Quiz | Deltagere | Kandidater | Viste spørgsmåls-id'er | Nye forventet / faktisk | Gentagelser forventet / faktisk | Balance forventet / faktisk | Belastning forventet / faktisk | Forventet fordeling kategori · sværhed | Faktisk fordeling kategori · sværhed | Visninger forventet / faktisk |
|---|---|---:|---|---|---|---|---|---|---|---|
| Singleplayer 1 | Ada | 30 | 17, 14, 20, 26, 6 | 5 / 5 | 0 / 0 | 38 / 38 | 0 / 0 | A 5 · EASY/MEDIUM 3+2 | A 5 · EASY 2 / MEDIUM 3 | 5 / 5 |
| Singleplayer 2 | Ada | 30 | 15, 19, 10, 16, 27 | 5 / 5 | 0 / 0 | 38 / 38 | 0 / 0 | A 5 · EASY/MEDIUM 3+2 | A 5 · EASY 2 / MEDIUM 3 | 5 / 5 |
| Singleplayer 3 | Ada | 30 | 13, 5, 25, 23, 2 | 5 / 5 | 0 / 0 | 38 / 38 | 0 / 0 | A 5 · EASY/MEDIUM 3+2 | A 5 · EASY 3 / MEDIUM 2 | 5 / 5 |
| Singleplayer 4 | Ada | 30 | 12, 9, 4, 18, 21 | 5 / 5 | 0 / 0 | 38 / 38 | 0 / 0 | A 5 · EASY/MEDIUM 3+2 | A 5 · EASY 3 / MEDIUM 2 | 5 / 5 |
| Singleplayer 5 | Ada | 30 | 30, 29, 1, 8, 11 | 5 / 5 | 0 / 0 | 38 / 38 | 0 / 0 | A 5 · EASY/MEDIUM 3+2 | A 5 · EASY 3 / MEDIUM 2 | 5 / 5 |
| Udvidet kategorivalg | Ada | 36 | 22, 32, 7, 35, 28 | 3 / 3 | 2 / 2 | 26 / 26 | 16,797 / 16,797 | A/B 3+2 · EASY/MEDIUM 3+2 | A 3 / B 2 · EASY 2 / MEDIUM 3 | 5 / 5 |
| Begrænset kandidatpulje | Ada | 6 | 36, 34, 33, 31, 32 | 0 / 0 | 5 / 5 | 38 / 38 | 512,041 / 512,041 | B 5 · EASY/MEDIUM 3+2 | B 5 · EASY 3 / MEDIUM 2 | 5 / 5 |
| Multiplayer 1 | Ada, Bo | 8 | 39, 40, 41, 37, 38 | 2 / 2 | 3 / 3 | 50 / 50 | 128,696 / 128,696 | M1 5 · EASY 5 | M1 5 · EASY 5 | 10 / 10 |
| Multiplayer 2 | Ada, Cia | 8 | 48, 49, 47, 45, 46 | 2 / 2 | 3 / 3 | 50 / 50 | 128,696 / 128,696 | M2 5 · EASY 5 | M2 5 · EASY 5 | 10 / 10 |
| Multiplayer 3 | Ada, Bo, Cia | 9 | 57, 55, 54, 53, 56 | 2 / 2 | 3 / 3 | 50 / 50 | 150,912 / 150,912 | M3 5 · EASY 5 | M3 5 · EASY 5 | 15 / 15 |

Kategorierne A og B er Basis og Udvidelse. M1, M2 og M3 er separate multiplayerpuljer. EASY er Let. MEDIUM er Middel. Fordelingen 3+2 tillader begge rækkefølger.

De første fem quizzer viste tilsammen 25 forskellige spørgsmål. Ved det udvidede kategorivalg fandtes stadig fem usete spørgsmål, alle i A. Et sæt med kun usete spørgsmål ville få et balancetal på 38. Balancetallet 26 krævede mindst to spørgsmål fra B, hvor alle kandidater var set før. Quizzen genbrugte præcis to.

| Quiz | Synlighed i PostgreSQL før svar, median / maksimum | Kvitteringsmaske per konto | Ændrede poster uden for quizzen |
|---|---:|---|---:|
| Singleplayer 1 | 92 / 211 ms | Ada 31 (alle fem runder) | 0 |
| Singleplayer 2 | 80 / 94 ms | Ada 31 (alle fem runder) | 0 |
| Singleplayer 3 | 79 / 83 ms | Ada 31 (alle fem runder) | 0 |
| Singleplayer 4 | 64 / 75 ms | Ada 31 (alle fem runder) | 0 |
| Singleplayer 5 | 65 / 77 ms | Ada 31 (alle fem runder) | 0 |
| Udvidet kategorivalg | 63 / 72 ms | Ada 31 (alle fem runder) | 0 |
| Begrænset kandidatpulje | 67 / 79 ms | Ada 31 (alle fem runder) | 0 |
| Multiplayer 1 | 12 / 69 ms | Ada 31 (alle fem runder), Bo 31 (alle fem runder) | 0 |
| Multiplayer 2 | 10 / 71 ms | Ada 31 (alle fem runder), Cia 31 (alle fem runder) | 0 |
| Multiplayer 3 | 68 / 72 ms | Ada 31 (alle fem runder), Bo 31 (alle fem runder), Cia 31 (alle fem runder) | 0 |

Tid er målt fra første automatiske observation af spørgsmålet i browseren til alle aktive kontis visning kunne læses i PostgreSQL, før svar blev afgivet. Grænsen var 2000 ms per runde. Efter hvert forløb blev baggrundsskriverens tomme kø og det endelige antal visninger kontrolleret.

| Multiplayer | Udeladt historik | Faktisk sæt under ændret historik (gentagelser) | Optimalt under ændret historik (gentagelser) |
|---|---|---:|---:|
| Multiplayer 1 | Ada | 3 | 1 |
| Multiplayer 1 | Bo | 3 | 2 |
| Multiplayer 2 | Ada | 3 | 1 |
| Multiplayer 2 | Cia | 3 | 2 |
| Multiplayer 3 | Ada | 3 | 1 |
| Multiplayer 3 | Bo | 3 | 2 |
| Multiplayer 3 | Cia | 3 | 2 |

For alle kontrafaktiske sammenligninger blev balance holdt på samme optimum. Det faktisk valgte sæt ville have været ringere, hvis den pågældende kontos historik blev udeladt.

| Quiz | Alternativ beregning | Faktisk sæts belastning med alternativet | Minimum med alternativet |
|---|---|---:|---:|
| Begrænset kandidatpulje | Uden tidsmæssigt henfald | 962,5 | 812,5 |
| Multiplayer 1 | Kun højeste individuelle belastning | 213,897 | 198,743 |
| Multiplayer 2 | Kun højeste individuelle belastning | 213,897 | 198,743 |
| Multiplayer 3 | Kun højeste individuelle belastning | 232,489 | 198,742 |

Disse sammenligninger har samme optimale balance og antal gentagelser. Det faktisk valgte sæt ville have været et andet ved den forenklede beregning.

For hver quiz matchede de fem viste ID'er det gemte sæt, og for hver deltagende konto steg visningstælleren med præcis én per vist spørgsmål. Både eksplicit visning før svar og det endelige resultat efter svar blev kontrolleret.
