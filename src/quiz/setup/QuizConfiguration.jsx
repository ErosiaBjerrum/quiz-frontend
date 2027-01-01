import { useEffect, useState } from "react";
import DifficultyIcon from "../../theme/DifficultyIcon";
import LeaveQuizButton from "../LeaveQuizButton";
import DisplayNameField from "../../player/DisplayNameField";
import QuestionProgress from "../QuestionProgress";
import Button from "../../components/Button";
import Icon from "../../components/Icon";
import { theme } from "../../theme";
import screen from "../../styles/Screen.module.css";
import styles from "./QuizConfiguration.module.css";
import { difficulties, isMultiplayerNameValid, quizRequest, selectGameMode } from "../quizSettings";
import { requestQuizOptions } from "../quizData";

const steps = ["Hvem spiller med?", "Hvor quizsulten er du?", "Vælg én eller flere sværhedsgrader", "Vælg én eller flere kategorier"];
const modes = [
  { value: "singleplayer", label: "Bare mig", icon: "singleplayer" },
  { value: "multiplayer", label: "Vi er flere", description: "Alle mod alle", icon: "group" },
  { value: "teams", label: "Vi er flere", description: "Hold", icon: "group" },
];
const teamCounts = [2, 3, 4, 5, 6, 7, 8].map(count => ({ value: count, label: String(count) }));
const questionOrderSelectionEnabled = false;
const questionOrders = [
  { value: "ASCENDING", label: "Tiltagende\nsværhedsgrad", icon: "ascending" },
  { value: "RANDOM", label: "Tilfældig\nsværhedsgrad", icon: "shuffle" },
];

export function Options({ name, label, options, selected, onChange, multiple = false, showDifficulty = false, className = "", disabled = false }) {
  return (
    <fieldset className={`${styles.options} ${className}`} disabled={disabled}>
      <legend>{label}</legend>
      {options.map(({ value, label: optionLabel, description, icon, category, categoryIconKey }, index) => (
        <label className={`${theme.surface} ${theme.choice} ${styles.option}`} key={value}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={value}
            checked={multiple ? selected.includes(value) : selected === value}
            onChange={() => onChange(value)}
          />
          {showDifficulty && <DifficultyIcon level={index + 1} className={styles.optionIcon} />}
          <span className={styles.optionContent}>
            {(icon || category) && <Icon name={icon} category={category} categoryIconKey={categoryIconKey} className={styles.categoryIcon} />}
            <span className={styles.optionLabel}>{optionLabel}{description && <span className={styles.optionDescription}>{description}</span>}</span>
          </span>
          {showDifficulty && (
            <span className={styles.coins} aria-hidden="true">
              {Array.from({ length: difficulties.length }, (_, coinIndex) => (
                <Icon name={coinIndex <= index ? "coin-active" : "coin-inactive"} key={coinIndex} />
              ))}
            </span>
          )}
          <span className={styles.checkmark} aria-hidden="true">
            <Icon name="correct" />
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function QuestionCountOptions({ options, selected, onChange, onRetry }) {
  if (options === null) return <p className={styles.help} role="status">Henter quizindstillinger…</p>;
  if (options === "error") {
    return (
      <>
        <p className={screen.error} role="alert">Quizindstillingerne kunne ikke hentes.</p>
        <Button variant="secondary" className={styles.retry} onClick={onRetry}>Prøv igen</Button>
      </>
    );
  }
  const counts = options.questionCounts.map(count => ({ value: count, label: String(count), description: "spørgsmål" }));
  return <Options name="question-count" label="Antal spørgsmål" className={styles.questionCounts}
    options={counts} selected={selected} onChange={onChange} />;
}

function SelectionActions({ options, selected, onChange, showCount = false }) {
  const allSelected = selected.length === options.length;

  return (
    <div className={styles.selectionActions}>
      {showCount && <span aria-live="polite"><span className={styles.selectionCount}>{selected.length} af {options.length}</span> valgt</span>}
      <Button variant="secondary" className={styles.selectAll}
        onClick={() => onChange(allSelected ? [] : options.map(({ value }) => value))}>
        {allSelected ? "Fravælg alle" : "Vælg alle"}
      </Button>
    </div>
  );
}

function focusStepHeading(heading) {
  if (heading) {
    heading.focus({ preventScroll: true });
    document.body.scrollTo(0, 0);
  }
}

function QuizConfiguration({ user, error, submitting, onStart, replay = false, onLeave, onPreview, preview, connectionNotice }) {
  const [step, setStep] = useState(replay ? 1 : 0);
  const [settings, setSettings] = useState({
    mode: replay ? "multiplayer" : null,
    guestName: "",
    guestAvatarId: null,
    numberOfQuestions: null,
    questionOrder: "ASCENDING",
    difficultyLevels: [],
    categoryIds: [],
  });
  const [options, setOptions] = useState(null);
  const categoryOptions = options?.categories ?? [];
  const guestNameStep = step === "guestName";
  const stepIndex = guestNameStep ? 0 : step;
  const title = guestNameStep ? "Vi er flere" : steps[stepIndex];
  const multiplayer = settings.mode === "multiplayer" || settings.mode === "teams";
  const needsGuestName = multiplayer && !user && !replay;
  const nameInvalid = needsGuestName && !isMultiplayerNameValid(settings.guestName);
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
    if (options !== null) return;
    const controller = new AbortController();
    requestQuizOptions(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setOptions(data ? {
        questionCounts: data.questionCounts,
        categories: data.categories.map(({ id, name, iconKey }) => ({ value: id, label: name, category: name, categoryIconKey: iconKey }))
          .sort((a, b) => a.label.localeCompare(b.label, "da")),
      } : "error");
    });

    return () => controller.abort();
  }, [options]);

  function changeSetting(name, value) {
    setSettings((previous) => ({ ...previous, [name]: value }));
  }

  function chooseMode(mode) {
    setSettings(previous => selectGameMode(previous, mode));
    setStep(mode !== "singleplayer" && !user ? "guestName" : 1);
  }

  function goBack() {
    if (guestNameStep) setStep(0);
    else if (step === 1 && needsGuestName) setStep("guestName");
    else setStep(step - 1);
  }

  function toggleSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: previous[name].includes(value)
        ? previous[name].filter((selected) => selected !== value)
        : [...previous[name], value],
    }));
  }

  function getSubmitLabel() {
    if (!finalStep && guestNameStep) return "Fortsæt";
    if (!finalStep) return "Næste";
    if (replay) return "Til venterum";
    if (multiplayer) return "Opret rum";
    return "Start quiz";
  }

  function submit(event) {
    event.preventDefault();
    if (step === 0 || !canSubmit) return;
    if (!finalStep) {
      setStep(stepIndex + 1);
      return;
    }

    onStart(quizRequest(settings, user, replay), multiplayer);
  }

  return (
    <>
      <header className={styles.configurationHeader}>
        {replay && <div className={styles.toolbar}>
          <LeaveQuizButton onLeave={onLeave} role="host" inRoom />
        </div>}
        <QuestionProgress progress={{ current: stepIndex + 1, total: steps.length }} label="Trin" />
      </header>
      <form
        className={`${styles.configuration}${finalStep ? ` ${styles.categoryStep}` : ""}`}
        onSubmit={submit}
        aria-labelledby="configuration-title"
      >
        <h2 key={step} id="configuration-title" ref={focusStepHeading} tabIndex={-1}>{title}</h2>
        {connectionNotice}
        {step === 0 && (
          <div className={styles.modeChoices}>
            {modes.map(({ value, label, description, icon }) => (
              <Button key={value} variant="answer" className={styles.modeCard} icon={icon} onClick={() => chooseMode(value)}>
                {label}
                {description && <span className={styles.modeDescription}>{description}</span>}
              </Button>
            ))}
          </div>
        )}
        {guestNameStep && (
          <>
            <div className={`${theme.surface} ${theme.panel} ${screen.field} ${styles.guestName}`}>
              <DisplayNameField id="username" name="username" label="Dit spillernavn" value={settings.guestName}
                onChange={(event) => changeSetting("guestName", event.target.value)} avatarId={settings.guestAvatarId}
                onAvatarChange={(id) => changeSetting("guestAvatarId", id)} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <QuestionCountOptions options={options} selected={settings.numberOfQuestions}
              onChange={(value) => changeSetting("numberOfQuestions", value)} onRetry={() => setOptions(null)} />
            {settings.mode === "teams" && (
              <Options name="team-count" label="Antal hold" className={styles.teamCounts}
                options={teamCounts} selected={settings.teamCount} onChange={(value) => changeSetting("teamCount", value)} />
            )}
          </>
        )}
        {step === 2 && (
          <>
            <div className={styles.selectionGroup}>
              {questionOrderSelectionEnabled && (
                <Options name="question-order" label="Spørgsmålsrækkefølge" className={styles.questionOrderOptions}
                  options={questionOrders} selected={settings.questionOrder} disabled={settings.difficultyLevels.length < 2}
                  onChange={(value) => changeSetting("questionOrder", value)} />
              )}
              <SelectionActions options={difficulties} selected={settings.difficultyLevels}
                onChange={(value) => changeSetting("difficultyLevels", value)} />
              <Options name="difficulty" label="Sværhedsgrader" options={difficulties} selected={settings.difficultyLevels}
                onChange={(value) => toggleSetting("difficultyLevels", value)} multiple showDifficulty className={styles.difficultyOptions} />
            </div>
          </>
        )}
        {finalStep && (
          <>
            {categoryOptions.length === 0 ? (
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
        {step === 0 && (
          <div className={styles.navigation}>
            <Button className={styles.backLink} variant="secondary" to="/" icon="back" aria-label="Tilbage">Tilbage</Button>
          </div>
        )}
        {step !== 0 && (
          <div className={styles.navigation}>
            {(!replay || step > 1) && (
              <Button className={styles.backLink} variant="secondary" icon="back" onClick={goBack} disabled={submitting} aria-label="Tilbage">Tilbage</Button>
            )}
            <Button type="submit" variant={finalStep ? "primary" : "forward"} disabled={!canSubmit} icon={!finalStep || multiplayer ? "next" : undefined}>
              {getSubmitLabel()}
            </Button>
          </div>
        )}
      </form>
    </>
  );
}

export default QuizConfiguration;
