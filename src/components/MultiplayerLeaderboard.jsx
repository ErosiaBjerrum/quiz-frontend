import screen from "./Screen.module.css";
import styles from "./MultiplayerLeaderboard.module.css";
import { PlayerName } from "./Avatar";
import LeaveQuizButton from "./LeaveQuizButton";
import Icon from "./Icon";
import Button from "./Button";
import { theme } from "../theme";

const medals = [
  { name: "guld", icon: "medal-gold" },
  { name: "sølv", icon: "medal-silver" },
  { name: "bronze", icon: "medal-bronze" },
];
const pointFormat = new Intl.NumberFormat("da-DK");

function MultiplayerLeaderboard({ players, progress, error, onContinue, onHome, onReplay, onAcceptReplay, onDeclineReplay,
  connectionNotice, actionsDisabled, waitingForHost, soloChoice, leaveRole }) {
  const isFinal = progress === undefined;

  return (
    <main className={`${styles.leaderboard} ${isFinal ? styles.final : styles.intermediate}`}>
      <header className={styles.heading}>
        <Icon name="trophy" className={styles.trophy} />
        <h2>{isFinal ? "Slutstilling" : "Pointtavle"}</h2>
        {!isFinal && <p>Stilling efter {progress.current}/{progress.total} spørgsmål</p>}
      </header>
      {error && <p className={screen.error} role="alert">{error}</p>}
      {connectionNotice}

      {isFinal ? (
        <ol className={styles.standings} role="list">
          {players.map(({ name, score, rank, avatarId }) => {
            const medal = medals[rank - 1];
            return (
              <li key={name} className={theme.surface} data-rank={rank} data-medal={medal?.name}>
                <span className={styles.medal} aria-hidden="true">{medal && <Icon name={medal.icon} />}<span>{rank}</span></span>
                <span className={styles.visuallyHidden}>{rank}. plads{medal && `, ${medal.name}`}</span>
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
      {isFinal ? (
        onAcceptReplay ? (
          <div className={styles.replayActions}>
            <h3>Spil igen?</h3>
            <div className={styles.replayChoices}>
              <Button onClick={onAcceptReplay} disabled={actionsDisabled}>Ja</Button>
              <Button variant="secondary" onClick={onDeclineReplay} disabled={actionsDisabled}>Nej</Button>
            </div>
          </div>
        ) : (
          <>
            {onReplay && <Button className={styles.home} onClick={onReplay} disabled={actionsDisabled}>Spil igen</Button>}
            <Button className={styles.home} variant={onReplay ? "secondary" : "primary"} onClick={onHome}>Til forsiden</Button>
          </>
        )
      ) : onContinue && !soloChoice ? (
        <Button onClick={onContinue} disabled={actionsDisabled}>Fortsæt quizzen</Button>
      ) : !waitingForHost && !soloChoice && (
        <p className={styles.waiting} role="status"><Icon name="hourglass" className={theme.waitingIcon} />Venter på, at værten fortsætter quizzen…</p>
      )}
      {!isFinal && onHome && <LeaveQuizButton onLeave={onHome} role={leaveRole ?? "participant"} />}
    </main>
  );
}

export default MultiplayerLeaderboard;
