import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { expiresSoon } from "../account/auth";
import JoinScreen from "./setup/JoinScreen";
import QuizConfiguration from "./setup/QuizConfiguration";
import QuestionScreen from "./question/QuestionScreen";
import SingleplayerResultScreen from "./results/SingleplayerResultScreen";
import MultiplayerFlow from "./multiplayer/MultiplayerFlow";
import QuizInterrupted from "./QuizInterrupted";
import { isId, isRound, readRoundTiming } from "./questionData";
import { isFeedback, postQuiz, requestQuiz } from "./quizData";
import { accountAlreadyInRoomError } from "./quizSettings";
import useWakeLock from "./useWakeLock";
import { loadQuizRoom, saveQuizRoom, clearQuizRoom } from "./multiplayer/quizRoomStorage";

const setupErrors = {
  NOT_ENOUGH_QUESTIONS: "Der er ikke nok spørgsmål til dine valg. Prøv færre spørgsmål eller et bredere filter.",
  INVALID_PLAYER_NAME: "Spillernavnet er ugyldigt.",
  ROOM_NOT_FOUND: "Rumkoden blev ikke fundet. Tjek koden, og prøv igen.",
  ROOM_ALREADY_STARTED: "Quizzen er allerede startet.",
  PLAYER_NAME_TAKEN: "Spillernavnet er allerede i brug i rummet.",
  ACCOUNT_ALREADY_IN_ROOM: accountAlreadyInRoomError,
  ROOM_FULL: "Der er ikke plads til flere spillere i rummet.",
};

function QuizFlow({ action, user, accessToken, renewSession, onLogout }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [game, setGame] = useState(null);
  const [error, setError] = useState(null);
  const [room, setRoom] = useState(() => loadQuizRoom(action));
  const [submitting, setSubmitting] = useState(false);
  const requestPending = useRef(false);
  const hasActiveQuizMarker = searchParams.get("aktiv") === "1";
  const gameType = game?.type;
  useWakeLock(gameType === "PLAYING");
  const presentedRound = gameType === "PLAYING" ? game.round.progress.current : null;
  const sessionId = game?.sessionId;
  const participantToken = game?.participantToken;

  useEffect(() => () => {
    requestPending.current = false;
  }, []);

  useEffect(() => {
    if (presentedRound) void postQuiz(`/${sessionId}/presented/${presentedRound}`, {}, participantToken);
  }, [sessionId, participantToken, presentedRound]);

  useEffect(() => {
    if (gameType === "PLAYING" && !hasActiveQuizMarker) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("aktiv", "1");
      setSearchParams(nextParams, { replace: true });
    } else if (gameType === "RESULT" && hasActiveQuizMarker) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("aktiv");
      setSearchParams(nextParams, { replace: true });
    }
  }, [gameType, hasActiveQuizMarker, searchParams, setSearchParams]);

  async function enterQuiz(path, settings) {
    if (requestPending.current) return;
    requestPending.current = true;
    setSubmitting(true);
    setError(null);

    let response;
    try {
      const needsRenewal = accessToken && expiresSoon(accessToken);
      if (!needsRenewal) response = await postQuiz(path, settings, undefined, accessToken);
      if (!requestPending.current) return;
      if (needsRenewal || (accessToken && response?.status === 401)) {
        const renewed = await renewSession(user.id);
        if (!requestPending.current) return;
        if (renewed.status === 401) {
          return setError("Din loginsession kunne ikke fornyes. Gå tilbage for at logge ind igen.");
        }
        if (renewed.status === 409) return setError(renewed.data.title);
        if (renewed.status !== 200) return setError("Din loginsession kunne ikke fornyes lige nu. Prøv igen.");
        response = await postQuiz(path, settings, undefined, renewed.data.token);
        if (!requestPending.current) return;
      }
    } finally {
      if (requestPending.current) {
        requestPending.current = false;
        setSubmitting(false);
      }
    }

    if (!response) return setError("Kunne ikke kommunikere med serveren.");
    if (response.status === 401) return setError("Din loginsession kunne ikke fornyes. Gå tilbage for at logge ind igen.");
    if (!response.ok) {
      const fallback = path === "/rooms/join" ? "Du kunne ikke deltage i quizzen." : "Quizzen kunne ikke oprettes.";
      return setError(setupErrors[response.data?.code] ?? fallback);
    }

    if (path) {
      if (!response.data) return setError("Kunne ikke kommunikere med serveren.");
      const isHost = path === "/rooms";
      const participation = { ...response.data, action, isHost };
      saveQuizRoom(participation);
      return setRoom(participation);
    }

    const { sessionId, participantToken, round } = response.data ?? {};
    const timing = isRound(round) && readRoundTiming(round);
    if (!isId(sessionId) || typeof participantToken !== "string" || !participantToken || !timing) {
      return interruptQuiz("Spørgsmålet kunne ikke hentes.");
    }
    setGame({ type: "PLAYING", sessionId, participantToken, round: { ...round, timing }, score: 0 });
  }

  function interruptQuiz(message) {
    requestPending.current = false;
    setGame({ type: "INTERRUPTED", message: message + " Quizzen er blevet afbrudt." });
  }

  async function submitAnswer(answerId) {
    if (requestPending.current) return;
    requestPending.current = true;
    const round = { ...game.round, selectedAnswerId: answerId };
    setGame({ ...game, round });

    const response = await postQuiz(`/${game.sessionId}/answer`, { answerId, round: round.progress.current }, game.participantToken);
    if (!response?.ok || !isFeedback(response.data)) {
      return interruptQuiz("Svaret kunne ikke bekræftes.");
    }

    const { totalScore, ...feedback } = response.data;
    setGame({ ...game, score: totalScore, round: { ...round, feedback } });
    requestPending.current = false;
  }

  async function nextQuestion() {
    if (requestPending.current) return;
    const { round, score } = game;
    if (round.feedback.finished) {
      setGame({
        type: "RESULT",
        result: { score, maxScore: round.feedback.maxScore },
      });
      return;
    }

    requestPending.current = true;
    const response = await requestQuiz(`/${game.sessionId}/question`, {
      headers: { "X-Quiz-Token": game.participantToken },
    });
    const nextRound = response?.data;
    const timing = isRound(nextRound) && readRoundTiming(nextRound);
    if (!response?.ok || !timing) return interruptQuiz("Spørgsmålet kunne ikke hentes.");
    setGame({ ...game, round: { ...nextRound, timing } });
    requestPending.current = false;
  }

  function leaveQuiz(message) {
    if (room) clearQuizRoom();
    navigate("/", { replace: true, ...(typeof message === "string" && { state: { quizNotice: message } }) });
  }

  if (room) {
    return <MultiplayerFlow room={room} onLeave={leaveQuiz} />;
  }

  if (gameType === "INTERRUPTED") {
    return <QuizInterrupted message={game.message} onHome={leaveQuiz} />;
  }

  if (action === "opret" && hasActiveQuizMarker && !game) {
    return <QuizInterrupted message="Quizzen blev afbrudt, da du forlod eller genindlæste siden." onHome={leaveQuiz} />;
  }

  if (gameType === "RESULT") {
    return <SingleplayerResultScreen result={game.result} onRestart={() => navigate("/")} />;
  }

  if (gameType === "PLAYING") {
    const { question, progress, timing, selectedAnswerId, feedback } = game.round;
    return (
      <QuestionScreen key={progress.current} question={question} progress={progress} totalScore={game.score} onAnswer={submitAnswer}
        timing={timing} selectedAnswerId={selectedAnswerId} answerRegistered={Boolean(feedback && !feedback.timedOut)}
        onTimeout={() => submitAnswer(null)}
        onLeave={leaveQuiz} feedback={feedback} onNext={nextQuestion}
        nextLabel={feedback?.finished ? "Se resultatet" : "Næste"} />
    );
  }

  const accountProps = {
    error,
    submitting,
    user,
    async onLogout() {
      setError(null);
      const loggedOut = await onLogout();
      if (!loggedOut) setError("Kunne ikke logge ud. Prøv igen.");
      return loggedOut;
    },
  };

  return action === "opret"
    ? <QuizConfiguration user={user} error={error} submitting={submitting}
        onStart={(settings, multiplayer) => enterQuiz(multiplayer ? "/rooms" : "", settings)} />
    : <JoinScreen {...accountProps} onJoinRoom={(settings) => enterQuiz("/rooms/join", settings)} />;
}

export default QuizFlow;
