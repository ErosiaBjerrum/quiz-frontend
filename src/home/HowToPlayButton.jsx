import { useRef } from "react";
import Button from "../components/Button";
import Icon from "../components/Icon";
import styles from "./HowToPlayButton.module.css";

const sections = [
  {
    icon: "create",
    title: "Ny quiz",
    text: "Spil alene, eller invitér andre med en rumkode.",
  },
  {
    icon: "join",
    title: "Deltag",
    text: "Indtast den 4-cifrede rumkode, du har fået fra quizværten.",
  },
  {
    icon: "login",
    title: "Hvorfor logge ind?",
    text: "BornQuiz husker, hvilke spørgsmål du har set, så du sjældnere får dem igen.",
  },
  {
    icon: "trophy",
    title: "Hvordan får jeg point?",
    text: "Jo hurtigere du svarer rigtigt, jo flere point får du. Sværere spørgsmål giver flere point.",
    note: "Ved holdspil tæller holdets gennemsnit.",
  },
];

export default function HowToPlayButton() {
  const dialog = useRef(null);
  const body = useRef(null);

  function open(event) {
    event.currentTarget.focus();
    dialog.current.showModal();
    body.current.scrollTop = 0;
  }

  function close() {
    dialog.current.close();
  }

  return (
    <>
      <Button className={styles.trigger} icon="question" aria-haspopup="dialog" onClick={open}>
        Sådan spiller du
      </Button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="how-to-play-title"
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <div className={styles.frame}>
          <div className={styles.panel}>
            <header className={styles.header}>
              <h2 id="how-to-play-title">Sådan spiller du</h2>
              <button type="button" aria-label="Luk" onClick={close}><Icon name="close" /></button>
            </header>
            <div ref={body} className={styles.body}>
              {sections.map(({ icon, title, text, note }) => (
                <section key={icon}>
                  <Icon name={icon} />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                    {note && <p>{note}</p>}
                  </div>
                </section>
              ))}
            </div>
            <Button className={styles.close} variant="secondary" onClick={close}>Luk</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
