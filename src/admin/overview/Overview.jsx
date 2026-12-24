import { useEffect, useState } from "react";
import { Link } from "react-router";
import { difficulties } from "../../components/quizSettings";
import { getCategoryIcon } from "../../components/categoryIcons";
import { BankIcon } from "../QuestionBankTable";
import ImportIcon from "../question-import/ImportIcon";
import { categoryLink, goalOptions, goalProgress, goalState, readGoal, recentLink, saveGoal } from "./overviewData";
import questionsIcon from "./assets/questions.png";
import categoriesIcon from "./assets/categories.png";
import imagesIcon from "./assets/images.png";
import coastline from "./assets/coastline.webp";
import styles from "./Overview.module.css";

export function OverviewActions() {
  return (
    <div className={styles.actions}>
      <Link to="/administration/import" className={styles.secondary}><ImportIcon name="upload" />Importér spørgsmål</Link>
      <Link to="/administration" className={styles.primary}><ImportIcon name="plus" />Opret spørgsmål</Link>
    </div>
  );
}

function DifficultyLabel({ value }) {
  return <span className={styles.difficulty} data-difficulty={value}><span aria-hidden="true" />{difficulties.find(level => level.value === value)?.label ?? "Ukendt"}</span>;
}

function Statistics({ data }) {
  const stats = [
    { label: "Aktive spørgsmål", value: data?.activeQuestions, icon: questionsIcon },
    { label: "Kategorier", value: data?.categories.length, icon: categoriesIcon },
    { label: "Med billede", value: data?.questionsWithImage, icon: imagesIcon },
  ];
  return (
    <section className={styles.statistics} aria-label="Statistik">
      {stats.map(stat => (
        <div className={styles.stat} key={stat.label}>
          <img src={stat.icon} alt="" />
          <div><strong>{stat.value === undefined ? "—" : stat.value.toLocaleString("da-DK")}</strong><span>{stat.label}</span></div>
        </div>
      ))}
      <img className={styles.coastline} src={coastline} alt="" />
    </section>
  );
}

function CategoryCounts({ categories, goal, onGoalChange }) {
  const { achieved, total, missing } = goalProgress(categories, goal);
  return (
    <section className={styles.panel} aria-label="Spørgsmål pr. kategori">
      <div className={styles.panelHeader}>
        <h2><BankIcon name="difficulty" />Spørgsmål pr. kategori</h2>
        <label className={styles.goal}>Minimum pr. sværhedsgrad:
          <select aria-label="Minimumsmål pr. kategori og sværhedsgrad" value={goal} onChange={event => onGoalChange(Number(event.target.value))}>
            {goalOptions.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {categories.length ? <div className={styles.tableScroll} role="region" aria-label="Fordeling af aktive spørgsmål" tabIndex={0}>
        <table className={styles.table}>
          <colgroup><col /><col span={difficulties.length} className={styles.difficultyColumn} /></colgroup>
          <thead><tr><th scope="col">Kategori</th>{difficulties.map(level => <th key={level.value} scope="col"><DifficultyLabel value={level.value} /></th>)}</tr></thead>
          <tbody>{categories.map(category => (
            <tr key={category.id}>
              <th scope="row"><span className={styles.categoryName}><img src={getCategoryIcon(category.name, category.iconKey)} alt="" />{category.name}</span></th>
              {difficulties.map(level => {
                const count = category.counts[level.value] ?? 0;
                return <td key={level.value}><Link className={styles.count} data-state={goalState(count, goal)}
                  aria-label={`${category.name}, ${level.label}, ${count} aktive spørgsmål`} to={categoryLink(category.id, level.value)}>{count.toLocaleString("da-DK")}</Link></td>;
              })}
            </tr>
          ))}</tbody>
        </table>
      </div> : <p className={styles.empty}>Der er endnu ingen kategorier.</p>}
      {total > 0 && <p className={styles.progress} role="status" data-complete={missing === 0}>
        {missing === 0 ? `Alle ${total.toLocaleString("da-DK")} felter har nået minimumsmålet!`
          : `${achieved.toLocaleString("da-DK")} af ${total.toLocaleString("da-DK")} felter har nået målet · Der mangler ${missing.toLocaleString("da-DK")} spørgsmål.`}
      </p>}
      <div className={styles.legend}><span><i data-state="below" />Under målet</span><span><i data-state="empty" />Ingen spørgsmål</span></div>
    </section>
  );
}

function RecentQuestions({ questions }) {
  return (
    <section className={`${styles.panel} ${styles.recent}`} aria-label="Senest tilføjet">
      <h2><svg width="1.2em" height="1.2em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9a9 9 0 1 1 1 8M3 4v5h5m4-3v6l4 2" /></svg>Senest tilføjet</h2>
      {questions.length ? <ul className={styles.recentList}>{questions.map(question => (
        <li key={question.questionId}><Link to={recentLink(question)}>
          <div><p className={styles.recentMeta}><span>{question.category || "Ukendt kategori"}</span><DifficultyLabel value={question.difficulty} /></p>
            <strong>{question.question}</strong></div><BankIcon name="right" />
        </Link></li>
      ))}</ul> : <p className={styles.empty}>Der er endnu ingen spørgsmål.</p>}
      <Link className={styles.bankLink} to="/administration/spoergsmaalsbank">Åbn spørgsmålsbank <BankIcon name="right" /></Link>
    </section>
  );
}

export default function Overview({ request }) {
  const [data, setData] = useState(null);
  const [goal, setGoal] = useState(readGoal);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    request("questions/overview").then(result => {
      if (current) { setData(result); setError(""); }
    }, reason => { if (current) setError(reason.message); });
    return () => { current = false; };
  }, [request, revision]);

  function changeGoal(value) {
    setGoal(value);
    saveGoal(value);
  }

  return (
    <section className={styles.overview} data-admin-page="overview" aria-label="Overblik">
      <Statistics data={data} />
      {error ? <div className={styles.panel}><p role="alert">{error}</p><button className={styles.secondary} onClick={() => { setError(""); setRevision(value => value + 1); }}>Prøv igen</button></div>
        : data ? <div className={styles.panels}><CategoryCounts categories={data.categories} goal={goal} onGoalChange={changeGoal} /><RecentQuestions questions={data.recentQuestions} /></div>
          : <p className={styles.panel} role="status">Indlæser overblik …</p>}
    </section>
  );
}
