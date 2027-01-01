import { teamColors, theme } from "../../theme";
import { PlayerName } from "../../player/Avatar";
import Icon from "../../components/Icon";
import styles from "./TeamSetup.module.css";

function TeamColor({ number }) {
  const backgroundColor = number ? teamColors[number - 1] : undefined;
  return <span aria-hidden="true" className={styles.color} style={{ backgroundColor }} />;
}

export default function TeamSetup({ draft, onChange, participants, participantIds, pendingNames, avatarIds }) {
  const { names, assignments } = draft;

  function renameTeam(index, value) {
    onChange({ ...draft, names: names.map((name, i) => i === index ? value : name) });
  }

  function assignPlayer(id, number) {
    onChange({ ...draft, assignments: { ...assignments, [id]: number } });
  }

  return (
    <>
      <section className={`${theme.surface} ${theme.panel} ${styles.section}`}>
        <h3>Holdnavne</h3>
        <div className={styles.teamNames}>
          {names.map((name, index) => (
            <label key={index} className={styles.field}>
              <TeamColor number={index + 1} />
              <input aria-label={`Navn på hold ${index + 1}`} value={name}
                onChange={event => renameTeam(index, event.target.value)} />
            </label>
          ))}
        </div>
      </section>

      <section className={`${theme.surface} ${theme.panel} ${styles.section}`}>
        <h3>Fordel spillere ({participants.length})</h3>
        <ul className={styles.players}>
          {participants.map((player, index) => {
            const id = participantIds[player];
            const selected = assignments[id];
            return (
              <li key={id}>
                <span className={styles.player}>
                  <PlayerName name={player} avatarId={avatarIds[player]} />
                  {index === 0 && <Icon name="crown" label="Vært" />}
                </span>
                {pendingNames.includes(player) ? (
                  <span className={styles.pending}><Icon name="hourglass" />Afventer svar</span>
                ) : (
                  <label className={styles.field}>
                    <TeamColor number={selected} />
                    <select aria-label={`Hold for ${player}`} value={selected || ""}
                      onChange={event => assignPlayer(id, Number(event.target.value))}>
                      <option value="">Vælg hold</option>
                      {names.map((name, i) => (
                        <option key={i} value={i + 1}>{name.trim() || `Hold ${i + 1}`}</option>
                      ))}
                    </select>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
