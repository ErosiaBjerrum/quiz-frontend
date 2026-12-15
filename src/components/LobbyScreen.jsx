import { useState, useEffect, useRef } from "react";
import QuestionScreen from "./QuestionScreen";
import MultiplayerLeaderboard from "./MultiplayerLeaderboard";
import LeaveQuizButton from "./LeaveQuizButton";
import QuizInterrupted from "./QuizInterrupted";
import { isId, isRound } from "./questionData";
import { applyMultiplayerError } from "./quizData";
import { accountAlreadyInRoomError } from "./quizSettings";
import { WS_URL } from "../backendConfig";
import screen from "./Screen.module.css";
import countdownStyles from "./StartCountdown.module.css";

const nextLabels = {
  NEXT_QUESTION: "Næste spørgsmål",
  SHOW_LEADERBOARD: "Vis pointtavle",
  SHOW_RESULT: "Se resultatet",
};

function LobbyScreen({ room, onLeave }) {
  const { sessionId, participantToken, isHost } = room;
  const [game, setGame] = useState({ type: "CONNECTING" });
  const socketRef = useRef(null);
  const leaveRole = isHost ? "host" : "participant";
  const presentedRound = game.type === "QUESTION" ? game.progress.current : null;

  useEffect(() => {
    const socket = socketRef.current;
    if (presentedRound && socket?.readyState === WebSocket.OPEN) socket.send("PRESENTED:" + presentedRound);
  }, [presentedRound]);

  useEffect(() => {
    const socket = new WebSocket(WS_URL + "/ws/quiz/" + sessionId);
    socketRef.current = socket;
    let clockRequestedAt;
    let serverClockOffset;

    function interruptInvalidMessage() {
      setGame({ type: "INTERRUPTED", message: "Serveren sendte ugyldige spildata. Quizzen kan ikke fortsætte." });
      socket.close();
    }

    socket.onopen = () => socket.send("AUTH:" + participantToken);
    socket.onmessage = (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return interruptInvalidMessage();
      }

      const { type, data } = message ?? {};
      if (typeof type !== "string") return interruptInvalidMessage();
      switch (type) {
        case "READY":
        case "PARTICIPANTS_UPDATED":
          if (!Array.isArray(data?.participants) || !data.participants.every((name) => typeof name === "string")
            || typeof data.canStart !== "boolean") {
            return interruptInvalidMessage();
          }
          if (type === "READY") {
            clockRequestedAt = performance.now();
            socket.send("CLOCK");
            setGame({ type: "LOBBY", ...data });
          } else {
            setGame((previous) => previous.type === "LOBBY" ? { ...previous, ...data } : previous);
          }
          break;
        case "ERROR":
          if (typeof data?.message === "string") {
            setGame((previous) => applyMultiplayerError(previous, data));
          }
          break;
        case "CLOCK":
          if (Number.isFinite(data?.serverTime) && clockRequestedAt !== undefined) {
            serverClockOffset = data.serverTime - (clockRequestedAt + performance.now()) / 2;
          }
          break;
        case "COUNTDOWN":
          if (Number.isFinite(data?.seconds)) setGame({ type, ...data });
          break;
        case "QUESTION": {
          if (!isRound(data)
            || !Number.isFinite(data.serverTime) || !Number.isFinite(data.deadline) || data.deadline <= data.serverTime) {
            return interruptInvalidMessage();
          }
          const clockOffset = serverClockOffset ?? (data.serverTime - performance.now());
          const timing = { duration: data.deadline - data.serverTime, endTime: data.deadline - clockOffset };
          setGame({ type, question: data.question, progress: data.progress, timing });
          break;
        }
        case "ANSWER_RECEIVED":
          setGame((previous) => previous.type === "QUESTION"
            ? { ...previous, answerRegistered: true, error: null } : previous);
          break;
        case "FEEDBACK": {
          const { correctAnswerId, correct, nextAction } = data ?? {};
          const nextLabel = nextLabels[nextAction];
          if (!isId(correctAnswerId) || typeof correct !== "boolean" || typeof nextLabel !== "string") {
            return interruptInvalidMessage();
          }
          setGame((previous) => ({ ...previous, feedback: { correctAnswerId, correct }, nextLabel }));
          break;
        }
        case "LEADERBOARD":
        case "QUIZ_FINISHED": {
          const rows = data?.rows;
          if (!Array.isArray(rows) || !rows.length || rows.some((row) =>
            typeof row?.name !== "string" || !Number.isFinite(row.score) || !isId(row.rank))) {
            return interruptInvalidMessage();
          }
          if (type === "LEADERBOARD" && (!isId(data.progress?.current) || !isId(data.progress?.total))) {
            return interruptInvalidMessage();
          }
          setGame({ type, ...data });
          break;
        }
        case "HOST_LEFT":
          setGame({ type: "INTERRUPTED", message: "Værten har forladt quizzen." });
          break;
        case "NOT_ENOUGH_PLAYERS":
          setGame({ type: "INTERRUPTED", message: "Der er ikke længere nok spillere til at fortsætte quizzen" });
          break;
      }
    };
    socket.onclose = ({ code, reason }) => {
      let message = "Forbindelsen til quizzen er afbrudt.";
      if (reason === "ACCOUNT_ALREADY_IN_ROOM") message = accountAlreadyInRoomError;
      if (code === 1011) message = "Quizzen blev afbrudt på grund af en serverfejl.";
      setGame((previous) => {
        if (previous.type === "QUIZ_FINISHED" || previous.type === "INTERRUPTED") return previous;
        return { type: "INTERRUPTED", message };
      });
    };

    return () => {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.close();
    };
  }, [sessionId, participantToken, isHost]);

  function leaveRoom() {
    socketRef.current?.close();
    onLeave();
  }

  function sendCommand(command) {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(command);
    return true;
  }

  function startQuiz() {
    if (sendCommand("START")) setGame((previous) => ({ ...previous, error: null }));
  }

  function submitAnswer(answerId) {
    if (sendCommand("ANSWER:" + answerId)) {
      setGame((previous) => ({ ...previous, selectedAnswerId: answerId }));
    }
  }

  if (game.type === "INTERRUPTED") {
    return <QuizInterrupted message={game.message} onHome={onLeave} />;
  }

  if (game.type === "LEADERBOARD" || game.type === "QUIZ_FINISHED") {
    return (
      <MultiplayerLeaderboard
        players={game.rows}
        progress={game.progress}
        error={game.error}
        onContinue={isHost && game.type === "LEADERBOARD" ? () => sendCommand("CONTINUE") : undefined}
        onHome={onLeave}
      />
    );
  }

  if (game.type === "COUNTDOWN") {
    return (
      <div className={countdownStyles.countdown} role="status">
        <span key={game.seconds}>{game.seconds}</span>
      </div>
    );
  }

  if (game.type === "QUESTION") {
    return (
      <QuestionScreen
        question={game.question}
        progress={game.progress}
        onAnswer={submitAnswer}
        onLeave={leaveRoom}
        leaveRole={leaveRole}
        timing={game.timing}
        selectedAnswerId={game.selectedAnswerId}
        answerRegistered={game.answerRegistered}
        error={game.error}
        feedback={game.feedback}
        nextLabel={game.nextLabel}
        onNext={isHost ? () => sendCommand("NEXT") : undefined}
      />
    );
  }

  return (
    <LobbyWaitingRoom roomCode={room.roomCode} participants={game.participants ?? []}
      isHost={isHost} canStart={game.canStart === true} connecting={game.type === "CONNECTING"}
      error={game.error} onStart={startQuiz} onLeave={leaveRoom} />
  );
}

function LobbyWaitingRoom({ roomCode, participants, isHost, canStart, connecting, error, onStart, onLeave }) {
  return (
    <main className={screen.lobby}>
      <LeaveQuizButton onLeave={onLeave} role={isHost ? "host" : "participant"} disabled={connecting} />

      <h2>Quizlobby</h2>
      <div className={screen.lobbyRoom}>
        <p className={screen.roomCode}>Rumkode <strong>{roomCode}</strong></p>
        <p>Del rumkoden med dine medspillere</p>
      </div>

      <div className={screen.lobbyParticipants}>
        <h3>Deltagere ({participants.length})</h3>
        <ul className={screen.players} role="list">
          {participants.map((participant, index) => (
            <li key={participant}>
              <span>{participant}</span>
              {index === 0 && (
                <svg className={screen.hostCrown} viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinejoin="round" role="img" aria-label="Vært">
                  <path d="M3 7l4 4 5-6 5 6 4-4-2 12H5z" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className={screen.lobbyStart}>
        {isHost ? (
          <>
            <button onClick={onStart} disabled={!canStart}>Start quiz</button>
            {!canStart && (
              <p className={screen.lobbyWaiting}>Der skal være mindst 2 spillere for at starte</p>
            )}
          </>
        ) : (
          <p className={screen.lobbyWaiting}>Venter på, at værten starter quizzen…</p>
        )}
        {error && <p className={screen.error} role="alert">{error}</p>}
      </div>
    </main>
  );
}

export default LobbyScreen;
