import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { expiresSoon, postAuth, requestAuth } from "./auth";
import AccountScreen from "./components/AccountScreen";
import QuizFlow from "./components/QuizFlow";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import UserChoicePage from "./pages/UserChoicePage";

function App() {
  const [session, setSession] = useState(undefined);
  const restoration = useRef(null);

  useEffect(() => {
    restoration.current ??= postAuth("refresh");
    let active = true;
    restoration.current.then(({ status, data }) => {
      if (active) setSession(status === 200 ? data : null);
    });
    return () => { active = false; };
  }, []);

  async function refreshSession() {
    const { status, data } = await postAuth("refresh");
    if (status === 200) setSession(data);
    if (status === 401) setSession(null);
    return status === 200 ? data : null;
  }

  async function renewSession() {
    return (await refreshSession())?.token ?? null;
  }

  async function changeProfile(method, body) {
    const userId = session.user.id;
    const needsRenewal = expiresSoon(session.token);
    let response = needsRenewal ? { status: 401 } : await requestAuth("me", method, body, session.token);
    if (response.status === 401) {
      const renewed = await refreshSession();
      if (!renewed) return response;
      if (renewed.user.id !== userId) {
        return { status: 409, data: { title: "En anden konto er nu logget ind. Prøv igen fra din profil." } };
      }
      response = await requestAuth("me", method, body, renewed.token);
    }

    if (response.status === 200) {
      setSession(current => current?.user.id === userId ? { ...current, user: response.data } : current);
    }
    if (response.status === 204) {
      setSession(current => current?.user.id === userId ? { accountDeleted: true } : current);
    }
    if (response.status === 401) {
      setSession(current => current?.user.id === userId ? null : current);
    }
    return response;
  }

  async function logout() {
    const { status } = await postAuth("logout");
    if (status === 204) setSession(null);
    return status === 204;
  }

  if (session === undefined) return <p role="status">Indlæser BornQuiz …</p>;
  return <AppRoutes session={session} onLogin={setSession} renewSession={renewSession}
    onLogout={logout} onChangeProfile={changeProfile} />;
}

export function AppRoutes({ session, onLogin, renewSession, onLogout, onChangeProfile }) {
  const user = session?.user;

  return (
    <Routes>
      <Route path="/" element={<HomePage user={user} />} />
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
