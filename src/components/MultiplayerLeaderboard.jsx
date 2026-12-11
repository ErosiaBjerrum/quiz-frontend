import result from "./ResultScreen.module.css";
import styles from "./MultiplayerLeaderboard.module.css";

const medals = ["guld", "sølv", "bronze"];
const pointFormat = new Intl.NumberFormat("da-DK");

function MultiplayerLeaderboard({ scores, questions, totalQuestions, onContinue, onHome }) {
  const isFinal = questions === undefined;
  const sortedScores = Object.entries(scores).sort(([, first], [, second]) => second - first);
  const placementScores = [...new Set(sortedScores.map(([, score]) => score))];
  const players = sortedScores.map(([name, score]) => ({
    name, score, rank: placementScores.indexOf(score) + 1,
  }));

  return (
    <main className={`${styles.leaderboard} ${isFinal ? styles.final : styles.intermediate}`}>
      <header className={styles.heading}>
        <div className={result.trophy} aria-hidden="true">
          <span className={result.cup} />
          <span className={result.stem} />
        </div>
        <h2 className={isFinal ? styles.visuallyHidden : undefined}>{isFinal ? "Slutstilling" : "Pointtavle"}</h2>
        {!isFinal && <p>Stilling efter {questions}/{totalQuestions} spørgsmål</p>}
      </header>

      {isFinal ? (
        <ol className={styles.standings} role="list">
          {players.map(({ name, score, rank }) => {
            const medal = medals[rank - 1];
            return (
              <li key={name} data-rank={rank} data-medal={medal}>
                <span className={styles.medal} aria-hidden="true"><span>{rank}</span></span>
                <span className={styles.visuallyHidden}>{rank}. plads{medal && `, ${medal}`}</span>
                <strong>{name}</strong>
                <span className={styles.finalScore}>{pointFormat.format(score)} point</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <table className={styles.scores}>
          <thead>
            <tr><th scope="col" aria-label="Placering" /><th scope="col">Spiller</th><th scope="col">Point</th></tr>
          </thead>
          <tbody>
            {players.map(({ name, score, rank }) => (
              <tr key={name}>
                <td><span className={styles.rank} data-rank={rank}>{rank}</span></td>
                <th scope="row">{name}</th>
                <td>{pointFormat.format(score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {isFinal ? (
        <button className={styles.home} onClick={onHome}>Til forsiden</button>
      ) : onContinue ? (
        <button onClick={onContinue}>Fortsæt quizzen</button>
      ) : (
        <p className={styles.waiting} role="status">Venter på, at værten fortsætter quizzen…</p>
      )}
    </main>
  );
}

export default MultiplayerLeaderboard;
