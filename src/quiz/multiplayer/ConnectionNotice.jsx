import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Icon from "../../components/Icon";
import LeaveQuizButton from "../LeaveQuizButton";
import { theme } from "../../theme";
import styles from "./ConnectionNotice.module.css";

export default function ConnectionNotice({ connected, presence = {}, onContinueAlone, onEndQuiz, onLeave, leaveRole }) {
  const { hostDeadline, disconnectedNames = [], newHost, soloChoice } = presence;
  if (connected && hostDeadline === undefined && !disconnectedNames.length && !newHost && !soloChoice) return null;

  const names = new Intl.ListFormat("da").format(disconnectedNames);
  return (
    <aside className={`${theme.theme} ${theme.surface} ${styles.notice}`}>
      <div role="status" className={styles.status}>
        {!connected && <p><Icon name="hourglass" className={theme.waitingIcon} />Genopretter forbindelsen ...</p>}
        {connected && hostDeadline !== undefined && (
          <p><Icon name="hourglass" className={theme.waitingIcon} /><span>Værten har mistet forbindelsen.<br />Vi venter på gentilslutning ...</span>
            <ReconnectCountdown key={hostDeadline} deadline={hostDeadline} /></p>
        )}
        {connected && names && <p>{names} har mistet forbindelsen.</p>}
        {connected && (newHost || soloChoice) && <p>{newHost && `${newHost} er ny vært.`}{newHost && soloChoice && " "}{soloChoice && "Du er den eneste tilbageværende spiller."}</p>}
      </div>
      {connected && soloChoice && (
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onContinueAlone}>Fortsæt alene</Button>
          <Button onClick={onEndQuiz}>Afslut quiz</Button>
        </div>
      )}
      {!connected && onLeave && <LeaveQuizButton variant="game" onLeave={onLeave} role={leaveRole} />}
    </aside>
  );
}

function ReconnectCountdown({ deadline }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <strong aria-live="off" className={styles.seconds}>{seconds} s</strong>;
}
