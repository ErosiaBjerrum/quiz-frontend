import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import JoinScreen from "./JoinScreen";
import QuizConfiguration from "./QuizConfiguration";
import QuestionScreen from "./QuestionScreen";
import ResultScreen from "./ResultScreen";
import LobbyScreen from "./LobbyScreen";
import QuizInterrupted from "./QuizInterrupted";
import QuestionErrorBoundary from "./QuestionErrorBoundary";
import { API_URL } from "../backendConfig";
import { requestQuestion, requestQuizStatus } from "./singleplayerData";
import { requestSingleplayerAnswer } from "./singleplayerAnswer";

function QuizFlow({ action, user, onLogout }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [session, setSession] = useState(null);
  const [question, setQuestion] = useState(null);
  const [selectedAnswerId, setSelectedAnswerId] = useState(null);
  const [totalScore, setTotalScore] = useState(0);
  const [interruptionMessage, setInterruptionMessage] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [correctQuestions, setCorrectQuestions] = useState(() => new Set());
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [room, setRoom] = useState(null);
  const answerLocked = useRef(false);
  const nextQuestionLocked = useRef(false);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const hasActiveQuizMarker = searchParams.get("aktiv") === "1";

  useEffect(() => {
    if (session && !hasActiveQuizMarker) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("aktiv", "1");
      setSearchParams(nextParams, { replace: true });
    } else if (result && hasActiveQuizMarker) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("aktiv");
      setSearchParams(nextParams, { replace: true });
    }
  }, [session, result, hasActiveQuizMarker, searchParams, setSearchParams]);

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
      if (!response.ok) {
        showStartError(data);
        return;
      }

      const firstQuestion = await loadQuestion(data);
      if (!firstQuestion) return;

      setSession(data);
      setCorrectQuestions(new Set());
      setTotalScore(0);
      setProgress({ current: 1, total: settings.numberOfQuestions });
      showQuestion(firstQuestion);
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

      if (response.ok) {
        const data = await response.json();
        setRoom({
          ...data,
          isHost: true,
          username: settings.username,
          totalQuestions: settings.numberOfQuestions,
        });
      } else if (response.headers.get("content-type")?.includes("application/json")) {
        showStartError(await response.json());
      } else {
        showStartError({ msg: await response.text() });
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  function showStartError(data) {
    setError(data.msg === "Not enough questions available"
      ? "Der er ikke nok spørgsmål til dine valg. Prøv færre spørgsmål eller et bredere filter."
      : data.msg ?? "Quizzen kunne ikke oprettes.");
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
        setRoom({ ...data, isHost: false, username });
      } else {
        setError(await response.text());
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  async function loadQuestion(quizSession) {
    const next = await requestQuestion(quizSession);
    if (!next) {
      setInterruptionMessage("Spørgsmålet kunne ikke hentes. Quizzen er blevet afbrudt.");
    }
    return next;
  }

  function showQuestion(next) {
    answerLocked.current = false;
    setSelectedAnswerId(null);
    setQuestion(next);
  }

  async function submitAnswer(answerId) {
    if (answerLocked.current) return;
    answerLocked.current = true;
    setSelectedAnswerId(answerId);

    let keepLocked = false;
    try {
      const { status, feedback: answerFeedback } = await requestSingleplayerAnswer(session, answerId);
      if (status === "rejected") return;
      keepLocked = true;
      if (status === "denied") {
        setInterruptionMessage("Adgangen til quizzen er afvist. Start en ny quiz.");
        return;
      }
      if (status === "interrupted") {
        setInterruptionMessage("Forbindelsen til serveren blev mistet. Quizzen er blevet afbrudt.");
        return;
      }

      if (answerFeedback.correct) {
        setCorrectQuestions((previous) => new Set([...previous, progress.current]));
      }
      setFeedback(answerFeedback);
      setTotalScore(answerFeedback.totalScore);
    } finally {
      if (!keepLocked) {
        answerLocked.current = false;
        setSelectedAnswerId(null);
      }
    }
  }

  async function nextQuestion() {
    if (nextQuestionLocked.current) return;
    nextQuestionLocked.current = true;
    setIsAdvancing(true);
    try {
      const status = await requestQuizStatus(session, progress);
      if (!status) {
        setInterruptionMessage("Quizstatus kunne ikke hentes. Quizzen er blevet afbrudt.");
        return;
      }

      if (status.finished) {
        setResult(status);
        setQuestion(null);
        setSession(null);
      } else {
        const next = await loadQuestion(session);
        if (!next) return;
        setProgress({
          current: status.answeredQuestions + 1,
          total: status.totalQuestions,
        });
        showQuestion(next);
      }
      setFeedback(null);
    } finally {
      nextQuestionLocked.current = false;
      setIsAdvancing(false);
    }
  }

  function leaveQuiz() {
    navigate("/", { replace: true });
  }

  if (room) {
    return <LobbyScreen room={room} onLeave={leaveQuiz} />;
  }

  if (interruptionMessage) {
    return <QuizInterrupted message={interruptionMessage} onHome={leaveQuiz} />;
  }

  if (action === "opret" && hasActiveQuizMarker && !session && !result) {
    return <QuizInterrupted message="Quizzen blev afbrudt, da du forlod eller genindlæste siden." onHome={leaveQuiz} />;
  }

  if (result) {
    return <ResultScreen result={result} correctCount={correctQuestions.size} onRestart={() => navigate("/")} />;
  }

  if (question) {
    return (
      <QuestionErrorBoundary onHome={leaveQuiz}>
        <QuestionScreen question={question} progress={progress} totalScore={totalScore} onAnswer={submitAnswer}
          selectedAnswerId={selectedAnswerId} hasAnswered={selectedAnswerId !== null}
          onLeave={leaveQuiz} feedback={feedback} onNext={nextQuestion} isAdvancing={isAdvancing} />
      </QuestionErrorBoundary>
    );
  }

  const accountProps = {
    error,
    user,
    onVerifyToken: verifyToken,
    onLogout() {
      setError(null);
      onLogout();
    },
  };

  return action === "opret"
    ? <QuizConfiguration {...accountProps} onStart={startQuiz} onCreateRoom={createMultiplayerRoom} />
    : <JoinScreen {...accountProps} onJoinRoom={joinMultiplayerRoom} />;
}

export default QuizFlow;
