import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { postAuth } from "./auth";
import AccountScreen from "./components/AccountScreen";
import QuizFlow from "./components/QuizFlow";
import HomePage from "./pages/HomePage";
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

  async function renewSession() {
    const { status, data } = await postAuth("refresh");
    if (status === 200) setSession(data);
    if (status === 401) setSession(null);
    return status === 200 ? data.token : null;
  }

  async function logout() {
    const { status } = await postAuth("logout");
    if (status === 204) setSession(null);
    return status === 204;
  }

  if (session === undefined) return <p role="status">Indlæser BornQuiz …</p>;
  return <AppRoutes session={session} onLogin={setSession} renewSession={renewSession} onLogout={logout} />;
}

export function AppRoutes({ session, onLogin, renewSession, onLogout }) {
  const user = session?.user;

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      {["opret", "deltag"].map((action) => (
        <Route key={action} path={action}>
          <Route
            index
            element={user ? <Navigate to="spil" replace /> : <UserChoicePage action={action} />}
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
