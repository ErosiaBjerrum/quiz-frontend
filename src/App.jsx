import { useState } from "react";
import StartScreen from "./components/StartScreen";
import QuestionScreen from "./components/QuestionScreen";
import FeedbackScreen from "./components/FeedbackScreen";
import ResultScreen from "./components/ResultScreen";
import LobbyScreen from "./components/LobbyScreen";
import RegisterScreen from "./components/RegisterScreen";
import LoginScreen from "./components/LoginScreen";

const API_URL = "https://quizapi.bybjerrum.dk";

function App() {
  const [sessionId, setSessionId] = useState(null);
  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [room, setRoom] = useState(null);
  const [showRegister, setShowRegister] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  async function startQuiz(settings) {
    setError(null);

    try {
      const response = await fetch(`${API_URL}/quizzes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (response.ok) {
        setSessionId(data.sessionId);
        await loadQuestion(data.sessionId);
      } else {
        setError(data.msg);
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function createMultiplayerRoom(settings) {
    setError(null);

    try {
      const response = await fetch(`${API_URL}/quizzes/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (response.ok) {
        setRoom({ ...data, isHost: true });
      } else {
        setError(data.msg);
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function joinMultiplayerRoom(username, roomCode) {
    setError(null);

    try {
      const response = await fetch(`${API_URL}/quizzes/rooms/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, roomCode }),
      });

      if (response.ok) {
        const data = await response.json();
        setRoom({ ...data, isHost: false });
      } else {
        setError(await response.text());
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function registerUser(credentials) {
    setError(null);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Bruger oprettet:", data);
        setShowRegister(false);
      } else {
        const data = await response.json();
        setError(data.msg);
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function loginUser(credentials) {
    setError(null);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (response.ok) {
        const data = await response.json();

        setUser({
          id: data.id,
          username: data.username,
        });

        setToken(data.token);
        setShowLogin(false);
      } else {
        setError(await response.text());
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function verifyToken() {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("HTTP-status:", response.status);
      console.log("Response:", await response.text());
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  function logoutUser() {
    setUser(null);
    setToken(null);
    setError(null);
  }

  async function loadQuestion(id) {
    const response = await fetch(`${API_URL}/quizzes/${id}/question`);

    setQuestion(await response.json());
  }

  async function submitAnswer(answerId) {
    const response = await fetch(`${API_URL}/quizzes/${sessionId}/answer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ answerId }),
    });

    if (response.ok) {
      setFeedback(await response.json());
    }
  }

  async function nextQuestion() {
    const response = await fetch(`${API_URL}/quizzes/${sessionId}/status`);

    const status = await response.json();

    if (status.finished) {
      setResult(status);
      setQuestion(null);
      setSessionId(null);
    } else {
      await loadQuestion(sessionId);
    }

    setFeedback(null);
  }

  if (showLogin) {
    return <LoginScreen onLogin={loginUser} error={error} />;
  }

  if (showRegister) {
    return <RegisterScreen onRegister={registerUser} error={error} />;
  }

  if (room) {
    return <LobbyScreen room={room} />;
  }

  if (result) {
    return <ResultScreen result={result} onRestart={() => setResult(null)} />;
  }

  if (feedback) {
    return <FeedbackScreen feedback={feedback} onNext={nextQuestion} />;
  }

  if (question) {
    return <QuestionScreen question={question} onAnswer={submitAnswer} />;
  }

  return (
    <StartScreen
      onStart={startQuiz}
      onCreateRoom={createMultiplayerRoom}
      onJoinRoom={joinMultiplayerRoom}
      error={error}
      user={user}
      onVerifyToken={verifyToken}
      onLogout={logoutUser}
      onShowRegister={() => {
        setError(null);
        setShowRegister(true);
      }}
      onShowLogin={() => {
        setError(null);
        setShowLogin(true);
      }}
    />
  );
}

export default App;
