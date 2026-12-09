import { useState } from "react";
import { useNavigate } from "react-router";
import StartScreen from "./StartScreen";
import QuestionScreen from "./QuestionScreen";
import FeedbackScreen from "./FeedbackScreen";
import ResultScreen from "./ResultScreen";
import LobbyScreen from "./LobbyScreen";
import { API_URL } from "../backendConfig";

function QuizFlow({ action, user, onLogout }) {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [room, setRoom] = useState(null);

  async function verifyToken() {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      console.log("HTTP-status:", response.status);
      console.log("Response:", await response.text());
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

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

  if (room) {
    return <LobbyScreen room={room} />;
  }

  if (result) {
    return <ResultScreen result={result} onRestart={() => navigate("/")} />;
  }

  if (feedback) {
    return <FeedbackScreen feedback={feedback} onNext={nextQuestion} />;
  }

  if (question) {
    return <QuestionScreen question={question} onAnswer={submitAnswer} />;
  }

  return (
    <StartScreen
      action={action}
      onStart={startQuiz}
      onCreateRoom={createMultiplayerRoom}
      onJoinRoom={joinMultiplayerRoom}
      error={error}
      user={user}
      onVerifyToken={verifyToken}
      onLogout={() => {
        setError(null);
        onLogout();
      }}
    />
  );
}

export default QuizFlow;
