import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import DisplayNameField from "./DisplayNameField";
import { AvatarImage } from "./Avatar";
import QuestionProgress from "./QuestionProgress";
import { getCategoryIcon } from "./categoryIcons";
import singleplayer from "../assets/icons/singleplayer.svg";
import multiplayerIllustration from "../assets/icons/multiplayer.svg";
import ascendingIcon from "../assets/icons/ascending.svg";
import shuffleIcon from "../assets/icons/shuffle.svg";
import screen from "./Screen.module.css";
import styles from "./QuizConfiguration.module.css";
import { difficulties, isMultiplayerNameValid, multiplayerNameError, scoringModes } from "./quizSettings";
import { requestCategories } from "./quizData";

const steps = ["Hvem spiller med?", "Hvor quizsulten er du?", "Hvor skarp er du?", "Hvad ved du noget om?"];
const modes = [
  { value: "singleplayer", label: "Bare mig", illustration: singleplayer },
  { value: "multiplayer", label: "Vi er flere", illustration: multiplayerIllustration },
];
const questionCounts = [5, 10, 15, 20].map((count) => ({ value: count, label: String(count), description: "spørgsmål" }));
const questionOrders = [
  { value: "ASCENDING", label: "Stigende", description: "rækkefølge", icon: ascendingIcon },
  { value: "RANDOM", label: "Tilfældig", description: "rækkefølge", icon: shuffleIcon },
];
function PlayerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="7" r="3" />
      <path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
    </svg>
  );
}

function Arrow({ right = false }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={right ? "M5 12h14m-7-7 7 7-7 7" : "M19 12H5m7-7-7 7 7 7"} />
    </svg>
  );
}

function ProfileMenu({ displayName, avatarId, onLogout, disabled }) {
  const menuRef = useRef(null);

  useEffect(() => {
    const menu = menuRef.current;

    function closeOutside(event) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }

    function closeOnEscape(event) {
      if (event.key !== "Escape" || !menu.open) return;
      const focusInside = menu.contains(document.activeElement);
      menu.open = false;
      if (focusInside) menu.firstElementChild.focus();
    }

    document.addEventListener("click", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details className={styles.profileMenu} ref={menuRef}>
      <summary>
        {avatarId ? <AvatarImage avatarId={avatarId} /> : <PlayerIcon />}
        <span>{displayName}</span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </summary>
      <div className={styles.profileDropdown}>
        <button type="button" onClick={onLogout} disabled={disabled}>Log af</button>
      </div>
    </details>
  );
}

export function Options({ name, label, options, selected, onChange, multiple = false, showDifficulty = false, className = "" }) {
  return (
    <fieldset className={`${styles.options} ${className}`}>
      <legend className={styles.srOnly}>{label}</legend>
      {options.map(({ value, label: optionLabel, description, icon, emoji }, index) => (
        <label className={styles.option} key={value}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={value}
            checked={multiple ? selected.includes(value) : selected === value}
            onChange={() => onChange(value)}
          />
          {showDifficulty && <DifficultyIcon level={index + 1} className={styles.optionIcon} />}
          <span className={styles.optionContent}>
            {icon && <img className={styles.categoryIcon} src={icon} alt="" />}
            <span className={styles.optionLabel}>{emoji && <><span className={styles.scoringEmoji} aria-hidden="true">{emoji}</span>{" "}</>}{optionLabel}{description && <span className={styles.optionDescription}>{description}</span>}</span>
          </span>
          {showDifficulty && (
            <span className={styles.coins} aria-hidden="true">
              {Array.from({ length: index + 1 }, (_, coinIndex) => <span key={coinIndex}>🪙</span>)}
            </span>
          )}
          <span className={styles.checkmark} aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"><path d="m4 8 3 3 5-6" /></svg>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function SelectionActions({ options, selected, onChange, showCount = false }) {
  const allSelected = selected.length === options.length;

  return (
    <div className={styles.selectionActions}>
      {showCount ? <span aria-live="polite">{selected.length} af {options.length} valgt</span>
        : <span>🪙 Jo sværere, jo flere point</span>}
      <button className={styles.selectAll} type="button"
        onClick={() => onChange(allSelected ? [] : options.map(({ value }) => value))}>
        {allSelected ? "Fravælg alle" : "Vælg alle"}
      </button>
    </div>
  );
}

function focusStepHeading(heading) {
  if (heading) {
    heading.focus({ preventScroll: true });
    document.body.scrollTo(0, 0);
  }
}

function QuizConfiguration({ user, error, submitting, onStart, onLogout, replay = false, onLeave, onPreview, preview, connectionNotice }) {
  const [step, setStep] = useState(0);
  const [settings, setSettings] = useState({
    mode: null,
    guestName: "",
    guestAvatarId: null,
    numberOfQuestions: null,
    scoringMode: "CLASSIC",
    questionOrder: "ASCENDING",
    difficultyLevels: [],
    categoryIds: [],
  });
  const [categories, setCategories] = useState(null);
  const categoriesLoading = categories === null;
  const categoryOptions = Array.isArray(categories) ? categories : [];
  const guestNameStep = step === "guestName";
  const stepIndex = guestNameStep ? 0 : step;
  const title = guestNameStep ? "Vi er flere" : steps[stepIndex];
  const multiplayer = settings.mode === "multiplayer";
  const needsGuestName = multiplayer && !user && !replay;
  const username = needsGuestName ? settings.guestName.trim() : "Gæst";
  const nameInvalid = needsGuestName && !isMultiplayerNameValid(username);
  const showNameError = nameInvalid && settings.guestName.length > 0;
  const finalStep = step === steps.length - 1;
  const validSteps = [
    settings.mode !== null && !nameInvalid,
    settings.numberOfQuestions !== null,
    settings.difficultyLevels.length > 0,
    settings.categoryIds.length > 0,
  ];
  const canSubmit = !submitting && (finalStep ? validSteps.every(Boolean) : validSteps[stepIndex]);
  const previewKey = replay && finalStep && settings.categoryIds.length > 0
    ? JSON.stringify({ numberOfQuestions: settings.numberOfQuestions, difficulties: settings.difficultyLevels, categoryIds: settings.categoryIds })
    : null;
  const repeatWarning = preview?.key === previewKey && preview.enoughQuestions && preview.newQuestions < preview.totalQuestions;

  useEffect(() => {
    if (!previewKey) return;
    const timeout = setTimeout(() => onPreview(previewKey), 150);
    return () => clearTimeout(timeout);
  }, [previewKey, onPreview]);

  useEffect(() => {
    if (!categoriesLoading) return;
    const controller = new AbortController();
    requestCategories(controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setCategories(data ? data.map(({ id, name }) => ({ value: id, label: name, icon: getCategoryIcon(name) }))
          .sort((a, b) => a.label.localeCompare(b.label, "da")) : "error");
      }
    });

    return () => controller.abort();
  }, [categoriesLoading]);

  function changeSetting(name, value) {
    setSettings((previous) => ({ ...previous, [name]: value }));
  }

  function chooseMode(mode) {
    changeSetting("mode", mode);
    setStep(mode === "multiplayer" && !user && !replay ? "guestName" : 1);
  }

  function goBack() {
    if (guestNameStep) setStep(0);
    else if (step === 1 && needsGuestName) setStep("guestName");
    else setStep(step - 1);
  }

  async function logout() {
    if (await onLogout()) setStep(0);
  }

  function toggleSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: previous[name].includes(value)
        ? previous[name].filter((selected) => selected !== value)
        : [...previous[name], value],
    }));
  }

  function submit(event) {
    event.preventDefault();
    if (step === 0 || !canSubmit) return;
    if (!finalStep) {
      setStep(stepIndex + 1);
      return;
    }

    onStart({
      username: user || replay ? undefined : username,
      ...(needsGuestName && { avatarId: settings.guestAvatarId }),
      numberOfQuestions: settings.numberOfQuestions,
      difficulties: settings.difficultyLevels,
      categoryIds: settings.categoryIds,
      questionOrder: settings.questionOrder,
      ...(multiplayer && { scoringMode: settings.scoringMode }),
    }, multiplayer);
  }

  return (
    <>
      <header className={styles.configurationHeader}>
        <div className={styles.toolbar}>
          {step === 0 && !replay && (
            <Link className={`button ${styles.previous} ${styles.homeLink}`} to="/">
              <Arrow /><span>Til forsiden</span>
            </Link>
          )}
          {replay ? <LeaveQuizButton onLeave={onLeave} role="host" inRoom />
            : user && <ProfileMenu displayName={user.displayName} avatarId={user.avatarId} onLogout={logout} disabled={submitting} />}
        </div>
        <QuestionProgress progress={{ current: stepIndex + 1, total: steps.length }} label="Trin" />
      </header>
      <form
        className={styles.configuration}
        onSubmit={submit}
        aria-labelledby="configuration-title"
      >
        <h2 key={step} id="configuration-title" ref={focusStepHeading} tabIndex={-1}>{title}</h2>
        {step === 0 && (
          <div className={styles.modeChoices}>
            {modes.filter(({ value }) => !replay || value === "multiplayer").map(({ value, label, illustration }) => (
              <button key={value} type="button" className={styles.modeCard}
                onClick={() => chooseMode(value)}>
                <img src={illustration} alt="" />
                {label}
              </button>
            ))}
          </div>
        )}
        {guestNameStep && (
          <>
            <div className={`${screen.field} ${styles.guestName}`}>
              <DisplayNameField id="username" name="username" label="Dit spillernavn" value={settings.guestName}
                describedBy={showNameError ? "player-name-error" : undefined}
                onChange={(event) => changeSetting("guestName", event.target.value)} avatarId={settings.guestAvatarId}
                onAvatarChange={(id) => changeSetting("guestAvatarId", id)} />
            </div>
            {showNameError && <p id="player-name-error" className={screen.error}>{multiplayerNameError}</p>}
          </>
        )}
        {step === 1 && (
          <>
            <Options name="question-count" label="Antal spørgsmål" className={styles.questionCounts}
              options={questionCounts}
              selected={settings.numberOfQuestions} onChange={(value) => changeSetting("numberOfQuestions", value)} />
            {multiplayer && (
              <Options name="scoring-mode" label="Pointmodel" options={scoringModes} selected={settings.scoringMode}
                onChange={(value) => changeSetting("scoringMode", value)} className={styles.scoringModes} />
            )}
          </>
        )}
        {step === 2 && (
          <>
            <p className={styles.instructions}>Vælg én eller flere sværhedsgrader.</p>
            <div className={styles.selectionGroup}>
              <SelectionActions options={difficulties} selected={settings.difficultyLevels}
                onChange={(value) => changeSetting("difficultyLevels", value)} />
              <Options name="difficulty" label="Sværhedsgrader" options={difficulties} selected={settings.difficultyLevels}
                onChange={(value) => toggleSetting("difficultyLevels", value)} multiple showDifficulty className={styles.difficultyOptions} />
              {settings.difficultyLevels.length >= 2 && (
                <Options name="question-order" label="Spørgsmålsrækkefølge" className={styles.questionOrderOptions}
                  options={questionOrders} selected={settings.questionOrder}
                  onChange={(value) => changeSetting("questionOrder", value)} />
              )}
            </div>
          </>
        )}
        {finalStep && (
          <>
            <p className={styles.instructions}>Vælg én eller flere kategorier.</p>
            {categories === "error" ? (
              <>
                <p className={screen.error} role="alert">Kategorierne kunne ikke hentes.</p>
                <button className={`${screen.secondary} ${styles.retry}`} type="button" onClick={() => setCategories(null)}>Prøv igen</button>
              </>
            ) : categoriesLoading ? (
              <p className={styles.help} role="status">Henter kategorier…</p>
            ) : categoryOptions.length === 0 ? (
              <p className={styles.help} role="status">Der er ingen tilgængelige kategorier.</p>
            ) : (
              <fieldset className={styles.selectionGroup} disabled={submitting}>
                <legend className={styles.srOnly}>Vælg kategorier</legend>
                <SelectionActions options={categoryOptions} selected={settings.categoryIds} showCount
                  onChange={(value) => changeSetting("categoryIds", value)} />
                <Options name="category" label="Kategorier" options={categoryOptions}
                  selected={settings.categoryIds} onChange={(value) => toggleSetting("categoryIds", value)} multiple className={styles.categoryOptions} />
              </fieldset>
            )}
          </>
        )}

        {repeatWarning && (
          <p className={styles.repeatWarning} role="status">
            {preview.newQuestions} af {preview.totalQuestions} spørgsmål er nye. De resterende {preview.totalQuestions - preview.newQuestions} har været med tidligere i dette rum. Vælg flere kategorier eller sværhedsgrader for at undgå gentagelser.
          </p>
        )}
        {error && <p className={screen.error} role="alert">{error}</p>}
        {connectionNotice}
        {step !== 0 && (
          <div className={styles.navigation}>
            <button type="button" className={styles.previous} onClick={goBack} disabled={submitting}>
              <Arrow /><span>Forrige</span>
            </button>
            <button type="submit" disabled={!canSubmit}>
              <span>{finalStep ? (replay ? "Til venterum" : multiplayer ? "Opret rum" : "Start quiz") : guestNameStep ? "Fortsæt" : "Næste"}</span>
              {(!finalStep || multiplayer) && <Arrow right />}
            </button>
          </div>
        )}
      </form>
    </>
  );
}

export default QuizConfiguration;
