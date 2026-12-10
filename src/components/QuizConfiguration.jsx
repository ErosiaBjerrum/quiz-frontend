import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { API_URL } from "../backendConfig";
import DifficultyIcon from "./DifficultyIcon";
import QuestionProgress from "./QuestionProgress";
import screen from "./Screen.module.css";
import styles from "./QuizConfiguration.module.css";
import { difficulties, isSelectionValid, questionCounts } from "./quizSettings";

const steps = ["Spiltype", "Antal spørgsmål", "Vælg én eller flere sværhedsgrader", "Kategorier"];
const modes = [
  { value: "singleplayer", label: "Singleplayer" },
  { value: "multiplayer", label: "Multiplayer" },
];

function Options({ name, label, options, selected, onChange, multiple = false, showDifficulty = false }) {
  return (
    <fieldset className={styles.options}>
      <legend className={styles.srOnly}>{label}</legend>
      {options.map(({ value, label: optionLabel }, index) => (
        <label className={styles.option} key={value}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={value}
            checked={multiple ? selected.includes(value) : selected === value}
            onChange={() => onChange(value)}
          />
          <span>{optionLabel}</span>
          {showDifficulty && <DifficultyIcon level={index + 1} className={styles.optionIcon} />}
        </label>
      ))}
    </fieldset>
  );
}

function QuizConfiguration({ user, error, onStart, onCreateRoom, onVerifyToken, onLogout }) {
  const [step, setStep] = useState(0);
  const [settings, setSettings] = useState({
    mode: "singleplayer",
    guestName: "",
    numberOfQuestions: null,
    difficultyLevels: [],
    categoryIds: [],
  });
  const [categories, setCategories] = useState(null);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryRequest, setCategoryRequest] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const heading = useRef(null);
  const title = steps[step];
  const multiplayer = settings.mode === "multiplayer";
  const username = (user?.username ?? (multiplayer ? settings.guestName : "Gæst")).trim();
  const categoryOptions = categories?.map(({ id, name }) => ({ value: id, label: name })) ?? [];
  const allCategoriesSelected = categoryOptions.length > 0 && settings.categoryIds.length === categoryOptions.length;
  const finalStep = step === steps.length - 1;
  const validSteps = [
    Boolean(username) && modes.some(({ value }) => value === settings.mode),
    questionCounts.includes(settings.numberOfQuestions),
    isSelectionValid(settings.difficultyLevels, difficulties),
    isSelectionValid(settings.categoryIds, categoryOptions),
  ];
  const canSubmit = !submitting && validSteps.slice(0, step + 1).every(Boolean);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/categories`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load categories");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Invalid category list");
        setCategories(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryError(true);
      });

    return () => controller.abort();
  }, [categoryRequest]);

  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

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

  async function submit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    if (!finalStep) {
      setStep(step + 1);
      return;
    }

    const start = multiplayer ? onCreateRoom : onStart;
    setSubmitting(true);
    try {
      await start({
        username,
        numberOfQuestions: settings.numberOfQuestions,
        difficulties: settings.difficultyLevels,
        categoryIds: settings.categoryIds,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const stepHeading = (
    <h2 id="configuration-title" ref={heading} tabIndex={-1}>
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
            {user ? (
              <>
                <p className={screen.signedIn}>Logget på som: {user.username}</p>
                <div className={styles.account}>
                  <button className={screen.secondary} type="button" onClick={onVerifyToken}>Test JWT</button>
                  <button className={screen.secondary} type="button" onClick={onLogout}>Log af</button>
                </div>
              </>
            ) : multiplayer && (
              <div className={screen.field}>
                <label htmlFor="username">Dit spillernavn</label>
                <input id="username" value={settings.guestName} required
                  onChange={(event) => changeSetting("guestName", event.target.value)} />
              </div>
            )}
          </>
        )}
        {step === 1 && (
          <Options name="question-count" label={title}
            options={questionCounts.map((count) => ({ value: count, label: String(count) }))}
            selected={settings.numberOfQuestions} onChange={(value) => changeSetting("numberOfQuestions", value)} />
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
            {categoryError ? (
              <>
                <p className={screen.error} role="alert">Kategorierne kunne ikke hentes.</p>
                <button className={screen.secondary} type="button" onClick={() => {
                  setCategoryError(false);
                  setCategoryRequest((previous) => previous + 1);
                }}>Prøv igen</button>
              </>
            ) : categories === null ? (
              <p className={styles.help} role="status">Henter kategorier…</p>
            ) : categories.length === 0 ? (
              <p className={styles.help} role="status">Der er ingen tilgængelige kategorier.</p>
            ) : (
              <fieldset className={styles.categoryChoices} disabled={submitting}>
                <legend className={styles.srOnly}>Vælg kategorier</legend>
                <button className={`${screen.secondary} ${styles.selectAll}`} type="button"
                  onClick={() => changeSetting("categoryIds", allCategoriesSelected ? [] : categories.map(({ id }) => id))}>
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
