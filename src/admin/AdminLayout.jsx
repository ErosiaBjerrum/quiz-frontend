import { Link, matchPath, useLocation } from "react-router";
import { AvatarImage } from "../components/Avatar";
import { ImportTemplateLink } from "./question-import/ImportUpload";
import { OverviewActions } from "./overview/Overview";
import pageStyles from "./AdminPage.module.css";
import styles from "./AdminLayout.module.css";

const navigation = [
  { to: "/administration/overblik", label: "Overblik", icon: "overview" },
  { to: "/administration", label: "Opret spørgsmål", icon: "create" },
  { to: "/administration/spoergsmaalsbank", label: "Spørgsmålsbank", icon: "bank" },
  { to: "/administration/import", label: "Importér spørgsmål", icon: "import" },
  { to: "/administration/kategorier", label: "Kategorier", icon: "categories" },
];

const icons = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  create: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  bank: <><rect x="5" y="7" width="14" height="14" rx="2" /><path d="M5 18H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m3-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1" /></>,
  import: <><path d="M12 16V3m-5 5 5-5 5 5M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4" /></>,
  categories: <><path d="m3 11 8-8h8l2 2v8l-8 8a2 2 0 0 1-2.8 0L3 14a2 2 0 0 1 0-3z" /><circle cx="16.5" cy="7.5" r="1" /></>,
  back: <path d="M19 12H5m7-7-7 7 7 7" />,
};

function AdminIcon({ name }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {icons[name]}
    </svg>
  );
}

export default function AdminLayout({ user, children }) {
  const { pathname } = useLocation();
  const page = navigation.find(item => matchPath({ path: item.to, end: true }, pathname));
  const isImport = page?.to === "/administration/import";
  const isOverview = page?.to === "/administration/overblik";
  const isCategories = page?.to === "/administration/kategorier";

  return (
    <div className={`${pageStyles.admin} ${styles.layout}`}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img src="/icons/app-icon-192.png" alt="" />
          <div>
            <strong>BornQuiz</strong>
            <span>Administration</span>
          </div>
        </div>

        <nav className={styles.navigation} aria-label="Administration">
          {navigation.map(({ to, label, icon }) => (
            <Link key={to} to={to} aria-current={page?.to === to ? "page" : undefined}
              className={page?.to === to ? `${styles.navLink} ${styles.active}` : styles.navLink}>
              <AdminIcon name={icon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <footer className={styles.footer}>
          <Link className={styles.navLink} to="/"><AdminIcon name="back" /><span>Til forsiden</span></Link>
          <Link className={styles.account} to="/min-profil" aria-label={`Min profil, ${user.displayName}`}>
            <AvatarImage avatarId={user.avatarId} />
            <div className={styles.accountDetails}>
              <strong>{user.displayName}</strong>
              <span>Administrator</span>
            </div>
          </Link>
        </footer>
      </aside>

      <main className={styles.main}>
        {!isCategories && <header className={`${styles.header}${isImport ? " " + styles.headerWithAction : ""}${isOverview ? " " + styles.overviewHeader : ""}`}>
          <h1>{page?.label ?? "Administration"}</h1>
          {isImport && <ImportTemplateLink />}
          {isOverview && <OverviewActions />}
        </header>}
        <div className={styles.workspace}>{children}</div>
      </main>
    </div>
  );
}
