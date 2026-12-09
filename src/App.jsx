import { useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import AccountScreen from "./components/AccountScreen";
import QuizFlow from "./components/QuizFlow";
import HomePage from "./pages/HomePage";
import UserChoicePage from "./pages/UserChoicePage";

function App() {
  const [user, setUser] = useState(null);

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
            element={<AccountScreen key={`${action}/log-ind`} user={user} onLogin={setUser} />}
          />
          <Route
            path="registrer"
            element={<AccountScreen key={`${action}/registrer`} user={user} register />}
          />
          <Route
            path="spil"
            element={
              <QuizFlow
                key={action}
                action={action}
                user={user}
                onLogout={() => setUser(null)}
              />
            }
          />
        </Route>
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
