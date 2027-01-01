import { useLayoutEffect, useRef } from "react";
import screen from "../../styles/Screen.module.css";
import styles from "./MultiplayerLeaderboard.module.css";
import { AvatarImage } from "../../player/Avatar";
import LeaveQuizButton from "../LeaveQuizButton";
import Icon from "../../components/Icon";
import Button from "../../components/Button";
import { teamColors, theme } from "../../theme";

const pointFormat = new Intl.NumberFormat("da-DK", { useGrouping: false, maximumFractionDigits: 0 });
const minimumNameSize = 20;

function StandingName({ name }) {
  const nameRef = useRef(null);

  useLayoutEffect(() => {
    const text = nameRef.current;
    const line = text.parentElement;

    function fitName() {
      text.style.fontSize = "";
      // Measure the full text before the browser applies ellipsis.
      line.style.textOverflow = "clip";
      const availableWidth = line.getBoundingClientRect().width;
      let size = parseFloat(getComputedStyle(text).fontSize);

      while (size > minimumNameSize && text.getBoundingClientRect().width > availableWidth) {
        size = Math.max(minimumNameSize, size - 1);
        text.style.fontSize = `${size}px`;
      }
      line.style.textOverflow = "";
    }

    fitName();
    const observer = new ResizeObserver(fitName);
    observer.observe(line);
    document.fonts.addEventListener("loadingdone", fitName);

    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fitName);
    };
  }, [name]);

  return <strong className={styles.standingName}><span ref={nameRef}>{name}</span></strong>;
}

function TeamStanding({ team }) {
  return (
    <>
      <span className={styles.teamColor} aria-hidden="true" style={{ backgroundColor: teamColors[team.teamNumber - 1] }} />
      <div className={styles.teamDetails}>
        <strong>{team.name}</strong>
        <span className={styles.teamScore}>{pointFormat.format(team.score)} point</span>
      </div>
      <ul className={styles.members} role="list">
        {team.members.map(({ name, score, avatarId, leftGame }) => (
          <li key={name}>
            <AvatarImage avatarId={avatarId} />
            <span className={styles.memberName}>{name}{leftGame && <small>Udtrådt</small>}</span>
            <span className={styles.memberScore}>{pointFormat.format(score)} point</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function MultiplayerLeaderboard({ players, progress, error, onContinue, onHome, onReplay, onAcceptReplay, onDeclineReplay,
  connectionNotice, actionsDisabled, waitingForHost, soloChoice, leaveRole }) {
  const isFinal = progress === undefined;
  const showTeams = players.every(row => Array.isArray(row.members));

  useLayoutEffect(() => {
    if (showTeams) document.body.scrollTo(0, 0);
  }, [showTeams]);

  return (
    <main className={`${styles.leaderboard} ${isFinal ? styles.final : styles.intermediate}`}>
      {!isFinal && onHome && (
        <header className={screen.quizToolbar}>
          <LeaveQuizButton onLeave={onHome} role={leaveRole ?? "participant"} />
        </header>
      )}
      <header className={styles.heading}>
        {isFinal && <Icon name="trophy" className={styles.trophy} />}
        <h2>{isFinal ? "Slutstilling" : `Stilling efter ${progress.current}/${progress.total} spørgsmål`}</h2>
      </header>
      {error && <p className={screen.error} role="alert">{error}</p>}
      {connectionNotice}

      <ol className={styles.standings} role="list">
        {players.map(row => (
          <li key={row.name} className={showTeams ? `${theme.surface} ${styles.team}` : theme.surface} data-rank={row.rank}>
            <span className={styles.rank} aria-hidden="true">{row.rank}.</span>
            <span className={styles.visuallyHidden}>{row.rank}. plads</span>
            {showTeams ? <TeamStanding team={row} /> : (
              <>
                <AvatarImage avatarId={row.avatarId} />
                <div className={styles.standingDetails}>
                  <StandingName name={row.name} />
                  <span className={styles.standingScore}>{pointFormat.format(row.score)} point</span>
                </div>
              </>
            )}
          </li>
        ))}
      </ol>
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
            {!onReplay && !actionsDisabled && !waitingForHost && (
              <p className={styles.replayHint}><Icon name="hourglass" /> Bliv her, hvis I spiller igen</p>
            )}
            {onReplay && <Button className={styles.home} onClick={onReplay} disabled={actionsDisabled}>Spil igen</Button>}
            <Button className={`${styles.home} ${styles.returnLink}`}
              variant="secondary" onClick={onHome}>Forlad rummet</Button>
          </>
        )
      ) : onContinue && !soloChoice ? (
        <Button onClick={onContinue} disabled={actionsDisabled}>Fortsæt quizzen</Button>
      ) : !waitingForHost && !soloChoice && (
        <p className={styles.waiting} role="status"><Icon name="hourglass" className={theme.waitingIcon} /><span>Venter på værten...</span></p>
      )}
    </main>
  );
}

export default MultiplayerLeaderboard;
