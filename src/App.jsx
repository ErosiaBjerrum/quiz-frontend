import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { expiresSoon, postAuth, requestAuth, refreshAuthSession, restoreSession } from "./account/auth";
import AccountScreen from "./account/AccountScreen";
import QuizFlow from "./quiz/QuizFlow";
import HomePage from "./home/HomePage";
import ProfilePage from "./account/ProfilePage";
import UserChoicePage from "./account/UserChoicePage";
import AdminPage from "./admin/AdminPage";
import { AdminOverview, AdminCreateQuestion, AdminQuestionBank, AdminQuestionImport, AdminCategories } from "./admin/AdminSections";
import screen from "./styles/Screen.module.css";
import { loadQuizRoom } from "./quiz/multiplayer/quizRoomStorage";
import { theme } from "./theme";
import Button from "./components/Button";

export function ApplicationScreen() {
  const { pathname } = useLocation();
  const quiz = /^\/(opret|deltag)(\/|$)/.test(pathname);
  return <div className={`screen-area${quiz ? ` quiz-flow ${theme.theme} ${theme.quizFlow}` : ""}`}><App /></div>;
}

function App() {
  const [session, setSession] = useState(undefined);
  const restoration = useRef(null);
  const restoring = session === undefined;
  const { pathname } = useLocation();
  const quizRoute = /^\/(opret|deltag)(\/|$)/.test(pathname);
  const quizAction = /^\/(opret|deltag)\/spil\/?$/.exec(pathname)?.[1];
  const resumingQuiz = quizAction && loadQuizRoom(quizAction);

  useEffect(() => {
    if (!restoring) return;
    restoration.current ??= restoreSession();
    let active = true;
    restoration.current.then(({ status, data }) => {
      if (active) setSession(status === 200 ? data : status === 401 ? null : "error");
    });
    return () => { active = false; };
  }, [restoring]);

  const renewSession = useCallback(async (userId) => {
    const response = await refreshAuthSession(userId);
    if (response.status === 200 || response.status === 401) {
      const renewed = response.status === 200 ? response.data : null;
      setSession(current => current?.user?.id === userId ? renewed : current);
    }
    return response;
  }, []);

  async function changeProfile(method, body) {
    const userId = session.user.id;
    const needsRenewal = expiresSoon(session.token);
    let response = needsRenewal ? { status: 401 } : await requestAuth("me", method, body, session.token);
    if (response.status === 401) {
      const renewed = await renewSession(userId);
      if (renewed.status !== 200) return renewed;
      response = await requestAuth("me", method, body, renewed.data.token);
    }

    if (response.status === 200) {
      setSession(current => current?.user?.id === userId ? { ...current, user: response.data } : current);
    }
    if (response.status === 204) {
      setSession(current => current?.user?.id === userId ? { accountDeleted: true } : current);
    }
    if (response.status === 401) {
      setSession(current => current?.user?.id === userId ? null : current);
    }
    return response;
  }

  async function logout() {
    const { status } = await postAuth("logout");
    if (status === 204) setSession(null);
    return status === 204;
  }

  if (restoring && !resumingQuiz) return <p role="status">Indlæser BornQuiz …</p>;
  if (session === "error" && !resumingQuiz) {
    function retry() {
      restoration.current = null;
      setSession(undefined);
    }
    return (
      <main className={quizRoute ? `${theme.surface} ${theme.panel}` : undefined}>
        <p className={screen.error} role="alert">Dit login kunne ikke gendannes lige nu.</p>
        {quizRoute ? <Button onClick={retry}>Prøv igen</Button> : <button onClick={retry}>Prøv igen</button>}
      </main>
    );
  }
  return <AppRoutes session={session} onLogin={setSession} renewSession={renewSession}
    onLogout={logout} onChangeProfile={changeProfile} />;
}

export function AppRoutes({ session, onLogin, renewSession, onLogout, onChangeProfile }) {
  const user = session?.user;

  return (
    <Routes>
      <Route path="/" element={<HomePage user={user} />} />
      <Route path="/administration" element={user?.role === "ADMIN"
        ? <AdminPage session={session} renewSession={renewSession} />
        : <Navigate to="/" replace />}>
        <Route index element={<AdminCreateQuestion />} />
        <Route path="overblik" element={<AdminOverview />} />
        <Route path="spoergsmaalsbank" element={<AdminQuestionBank />} />
        <Route path="import" element={<AdminQuestionImport />} />
        <Route path="kategorier" element={<AdminCategories />} />
      </Route>
      <Route path="/min-profil" element={user
        ? <ProfilePage user={user} onChangeProfile={onChangeProfile} onLogout={onLogout} />
        : <Navigate to="/" replace state={session?.accountDeleted ? { accountDeleted: true } : null} />} />
      {["opret", "deltag"].map((action) => (
        <Route key={action} path={action}>
          <Route
            index
            element={user ? <Navigate to="spil" replace /> : <UserChoicePage action={action} onLogin={onLogin} />}
          />
          <Route
            path="log-ind"
            element={<AccountScreen key={`${action}/log-ind`} user={user} onLogin={onLogin} />}
          />
          <Route
            path="registrer"
            element={<AccountScreen key={`${action}/registrer`} user={user} onLogin={onLogin} register />}
          />
          <Route
            path="spil"
            element={
              <QuizFlow key={action} action={action} user={user} accessToken={session?.token}
                renewSession={renewSession} onLogout={onLogout} />
            }
          />
        </Route>
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
