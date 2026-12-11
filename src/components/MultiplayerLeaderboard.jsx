import screen from "./Screen.module.css";
import result from "./ResultScreen.module.css";
import styles from "./MultiplayerLeaderboard.module.css";

function MultiplayerLeaderboard({ scores, questions, totalQuestions, onContinue, onHome }) {
  const players = Object.entries(scores).sort(([, first], [, second]) => second - first);
  const isFinal = questions === undefined;

  return (
    <main className={isFinal ? styles.leaderboard : `${styles.leaderboard} ${styles.intermediate}`}>
      <header className={styles.heading}>
        <div className={result.trophy} aria-hidden="true">
          <span className={result.cup} />
          <span className={result.stem} />
        </div>
        <h2>{isFinal ? "Quiz afsluttet!" : "Pointtavle"}</h2>
        <p>{isFinal ? "Endelig pointstilling" : `Stilling efter ${questions}/${totalQuestions} spørgsmål`}</p>
      </header>

      <table className={styles.scores}>
        <thead>
          <tr><th scope="col" aria-label="Placering" /><th scope="col">Spiller</th><th scope="col">Point</th></tr>
        </thead>
        <tbody>
          {players.map(([name, score]) => {
            const rank = players.findIndex(([, otherScore]) => score === otherScore) + 1;
            return (
              <tr key={name}>
                <td><span className={styles.rank} data-rank={rank}>{rank}</span></td>
                <th scope="row">{name}</th>
                <td>{score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {isFinal ? (
        <button className={screen.compactActions} onClick={onHome}>Til forsiden</button>
      ) : onContinue ? (
        <button onClick={onContinue}>Fortsæt quizzen</button>
      ) : (
        <p className={styles.waiting} role="status">Venter på, at værten fortsætter quizzen…</p>
      )}
    </main>
  );
}

export default MultiplayerLeaderboard;
