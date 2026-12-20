import result from "./ResultScreen.module.css";
import screen from "./Screen.module.css";
import styles from "./MultiplayerLeaderboard.module.css";
import { PlayerName } from "./Avatar";
import LeaveQuizButton from "./LeaveQuizButton";

const medals = ["guld", "sølv", "bronze"];
const pointFormat = new Intl.NumberFormat("da-DK");

function MultiplayerLeaderboard({ players, progress, error, onContinue, onHome, onReplay, onAcceptReplay, onDeclineReplay,
  connectionNotice, actionsDisabled, waitingForHost, soloChoice, leaveRole }) {
  const isFinal = progress === undefined;

  return (
    <main className={`${styles.leaderboard} ${isFinal ? styles.final : styles.intermediate}`}>
      <header className={styles.heading}>
        <div className={result.trophy} aria-hidden="true">
          <span className={result.cup} />
          <span className={result.stem} />
        </div>
        <h2 className={isFinal ? styles.visuallyHidden : undefined}>{isFinal ? "Slutstilling" : "Pointtavle"}</h2>
        {!isFinal && <p>Stilling efter {progress.current}/{progress.total} spørgsmål</p>}
      </header>

      {isFinal ? (
        <ol className={styles.standings} role="list">
          {players.map(({ name, score, rank, avatarId }) => {
            const medal = medals[rank - 1];
            return (
              <li key={name} data-rank={rank} data-medal={medal}>
                <span className={styles.medal} aria-hidden="true"><span>{rank}</span></span>
                <span className={styles.visuallyHidden}>{rank}. plads{medal && `, ${medal}`}</span>
                <strong><PlayerName name={name} avatarId={avatarId} /></strong>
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
            {players.map(({ name, score, rank, avatarId }) => (
              <tr key={name}>
                <td><span className={styles.rank} data-rank={rank}>{rank}</span></td>
                <th scope="row"><PlayerName name={name} avatarId={avatarId} /></th>
                <td>{pointFormat.format(score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {error && <p className={screen.error} role="alert">{error}</p>}
      {connectionNotice}

      {isFinal ? (
        onAcceptReplay ? (
          <div className={styles.replayActions}>
            <h3>Spil igen?</h3>
            <div className={styles.replayChoices}>
              <button onClick={onAcceptReplay} disabled={actionsDisabled}>Ja</button>
              <button className={screen.secondary} onClick={onDeclineReplay} disabled={actionsDisabled}>Nej</button>
            </div>
          </div>
        ) : (
          <>
            {onReplay && <button className={styles.home} onClick={onReplay} disabled={actionsDisabled}>Spil igen</button>}
            <button className={`${styles.home} ${onReplay ? screen.secondary : ""}`} onClick={onHome}>Til forsiden</button>
          </>
        )
      ) : onContinue && !soloChoice ? (
        <button onClick={onContinue} disabled={actionsDisabled}>Fortsæt quizzen</button>
      ) : !waitingForHost && !soloChoice && (
        <p className={styles.waiting} role="status">Venter på, at værten fortsætter quizzen…</p>
      )}
      {!isFinal && onHome && <LeaveQuizButton onLeave={onHome} role={leaveRole ?? "participant"} />}
    </main>
  );
}

export default MultiplayerLeaderboard;
