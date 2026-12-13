import { useEffect, useState } from "react";
import { Link } from "react-router";
import { API_URL } from "../backendConfig";
import DifficultyIcon from "./DifficultyIcon";
import QuestionProgress from "./QuestionProgress";
import screen from "./Screen.module.css";
import styles from "./QuizConfiguration.module.css";
import { difficulties, isMultiplayerNameValid, multiplayerNameError } from "./quizSettings";

const steps = ["Spiltype", "Antal spørgsmål", "Vælg én eller flere sværhedsgrader", "Kategorier"];
const modes = [
  { value: "singleplayer", label: "Singleplayer" },
  { value: "multiplayer", label: "Multiplayer" },
];
const questionCounts = [5, 10, 15, 20].map((count) => ({ value: count, label: String(count) }));
const scoringModes = [
  { value: "CLASSIC", label: "Klassisk", description: "Point baseret på sværhedsgrad." },
  { value: "SPEED_BONUS", label: "Hastighedsbonus", description: "Jo hurtigere du svarer korrekt, desto flere point får du." },
];

function Options({ name, label, options, selected, onChange, multiple = false, showDifficulty = false, className = "" }) {
  return (
    <fieldset className={`${styles.options} ${className}`}>
      <legend className={styles.srOnly}>{label}</legend>
      {options.map(({ value, label: optionLabel, description }, index) => (
        <label className={styles.option} key={value}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={value}
            checked={multiple ? selected.includes(value) : selected === value}
            onChange={() => onChange(value)}
          />
          <span>{optionLabel}{description && <span className={styles.optionDescription}>{description}</span>}</span>
          {showDifficulty && <DifficultyIcon level={index + 1} className={styles.optionIcon} />}
        </label>
      ))}
    </fieldset>
  );
}

function focusStepHeading(heading) {
  if (heading) {
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function QuizConfiguration({ user, error, submitting, onStart, onLogout }) {
  const [step, setStep] = useState(0);
  const [settings, setSettings] = useState({
    mode: "singleplayer",
    guestName: "",
    numberOfQuestions: null,
    scoringMode: "CLASSIC",
    difficultyLevels: [],
    categoryIds: [],
  });
  const [categories, setCategories] = useState(null);
  const categoriesLoading = categories === null;
  const categoryOptions = Array.isArray(categories) ? categories : [];
  const title = steps[step];
  const multiplayer = settings.mode === "multiplayer";
  const needsGuestName = multiplayer && !isMultiplayerNameValid(user?.username ?? "");
  const username = (needsGuestName ? settings.guestName : user?.username ?? "Gæst").trim();
  const nameInvalid = needsGuestName && !isMultiplayerNameValid(username);
  const allCategoriesSelected = settings.categoryIds.length === categoryOptions.length;
  const finalStep = step === steps.length - 1;
  const validSteps = [
    Boolean(username) && !nameInvalid,
    settings.numberOfQuestions !== null,
    settings.difficultyLevels.length > 0,
    settings.categoryIds.length > 0,
  ];
  const canSubmit = !submitting && (finalStep ? validSteps.every(Boolean) : validSteps[step]);

  useEffect(() => {
    if (!categoriesLoading) return;
    const controller = new AbortController();
    fetch(`${API_URL}/categories`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load categories");
        return response.json();
      })
      .then((data) => setCategories(data.map(({ id, name }) => ({ value: id, label: name }))))
      .catch(() => {
        if (!controller.signal.aborted) setCategories("error");
      });

    return () => controller.abort();
  }, [categoriesLoading]);

  function changeSetting(name, value) {
    setSettings((previous) => ({ ...previous, [name]: value }));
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
    if (!canSubmit) return;
    if (!finalStep) {
      setStep(step + 1);
      return;
    }

    onStart({
      username,
      numberOfQuestions: settings.numberOfQuestions,
      difficulties: settings.difficultyLevels,
      categoryIds: settings.categoryIds,
      ...(multiplayer && { scoringMode: settings.scoringMode }),
    }, multiplayer);
  }

  const stepHeading = (
    <h2 key={step} id="configuration-title" ref={focusStepHeading} tabIndex={-1}>
      {step === 2 ? <>Vælg én eller<br />flere sværhedsgrader</> : title}
    </h2>
  );

  return (
    <>
      <QuestionProgress progress={{ current: step + 1, total: steps.length }} label="Trin" />
      <form
        className={finalStep ? `${styles.configuration} ${styles.categoryStep}` : styles.configuration}
        onSubmit={submit}
        aria-labelledby="configuration-title"
      >
        {step !== 2 && stepHeading}
        {step === 0 && (
          <>
            <Options name="mode" label={title} options={modes} selected={settings.mode}
              onChange={(value) => changeSetting("mode", value)} />
            {user && (
              <>
                <p className={screen.signedIn}>Logget på som: {user.username}</p>
                <button className={`${screen.secondary} ${styles.logout}`} type="button" onClick={onLogout}>Log af</button>
              </>
            )}
            {needsGuestName && (
              <div className={screen.field}>
                <label htmlFor="username">Dit spillernavn</label>
                <input id="username" value={settings.guestName} required
                  aria-describedby={nameInvalid ? "player-name-error" : undefined}
                  onChange={(event) => changeSetting("guestName", event.target.value)} />
              </div>
            )}
            {nameInvalid && <p id="player-name-error" className={screen.error}>{multiplayerNameError}</p>}
          </>
        )}
        {step === 1 && (
          <>
            <Options name="question-count" label={title}
              options={questionCounts}
              selected={settings.numberOfQuestions} onChange={(value) => changeSetting("numberOfQuestions", value)} />
            {multiplayer && (
              <Options name="scoring-mode" label="Pointmodel" options={scoringModes} selected={settings.scoringMode}
                onChange={(value) => changeSetting("scoringMode", value)} className={styles.scoringModes} />
            )}
          </>
        )}
        {step === 2 && (
          <div className={styles.difficultyStep}>
            {stepHeading}
            <Options name="difficulty" label={title} options={difficulties} selected={settings.difficultyLevels}
              onChange={(value) => toggleSetting("difficultyLevels", value)} multiple showDifficulty />
          </div>
        )}
        {finalStep && (
          <>
            {categories === "error" ? (
              <>
                <p className={screen.error} role="alert">Kategorierne kunne ikke hentes.</p>
                <button className={screen.secondary} type="button" onClick={() => setCategories(null)}>Prøv igen</button>
              </>
            ) : categoriesLoading ? (
              <p className={styles.help} role="status">Henter kategorier…</p>
            ) : categoryOptions.length === 0 ? (
              <p className={styles.help} role="status">Der er ingen tilgængelige kategorier.</p>
            ) : (
              <fieldset className={styles.categoryChoices} disabled={submitting}>
                <legend className={styles.srOnly}>Vælg kategorier</legend>
                <button className={`${screen.secondary} ${styles.selectAll}`} type="button"
                  onClick={() => changeSetting("categoryIds", allCategoriesSelected ? [] : categoryOptions.map(({ value }) => value))}>
                  {allCategoriesSelected ? "Fravælg alle" : "Vælg alle"}
                </button>
                <Options name="category" label={title} options={categoryOptions}
                  selected={settings.categoryIds} onChange={(value) => toggleSetting("categoryIds", value)} multiple />
              </fieldset>
            )}
          </>
        )}

        {error && <p className={screen.error} role="alert">{error}</p>}
        <div className={styles.navigation}>
          {step === 0 ? (
            <Link className={`button ${screen.secondary}`} to={user ? "/" : ".."}>Tilbage</Link>
          ) : (
            <button type="button" className={screen.secondary} disabled={submitting}
              onClick={() => setStep(step - 1)}>Tilbage</button>
          )}
          <button type="submit" disabled={!canSubmit}>
            {finalStep ? (multiplayer ? "Opret lobby" : "Start quiz") : "Næste"}
          </button>
        </div>
      </form>
    </>
  );
}

export default QuizConfiguration;
