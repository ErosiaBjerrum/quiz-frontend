import { useState, useEffect, useRef, useCallback, useId } from "react";
import QuestionScreen from "./QuestionScreen";
import MultiplayerLeaderboard from "./MultiplayerLeaderboard";
import LeaveQuizButton from "./LeaveQuizButton";
import QuizInterrupted from "./QuizInterrupted";
import QuizConfiguration from "./QuizConfiguration";
import { PlayerName } from "./Avatar";
import { isId, isRound } from "./questionData";
import { applyMultiplayerError } from "./quizData";
import { accountAlreadyInRoomError, scoringModes } from "./quizSettings";
import { WS_URL } from "../backendConfig";
import screen from "./Screen.module.css";
import countdownStyles from "./StartCountdown.module.css";
import dialogStyles from "./LeaveQuizButton.module.css";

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
  const answerStart = game.timing?.startTime;

  useEffect(() => {
    const socket = socketRef.current;
    if (!presentedRound) return;
    const timeout = setTimeout(() => {
      if (socket?.readyState === WebSocket.OPEN) socket.send("PRESENTED:" + presentedRound);
    }, Math.max(0, answerStart - performance.now()));
    return () => clearTimeout(timeout);
  }, [presentedRound, answerStart]);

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
            setGame((previous) => ({ ...applyMultiplayerError(previous, data), submitting: false }));
          }
          break;
        case "REPLAY_CONFIGURATION":
          setGame({ type: "CONFIGURING" });
          break;
        case "REPLAY_INVITATION":
          setGame((previous) => ({ ...previous, invited: true, error: null }));
          break;
        case "REPLAY_LOBBY":
          setGame(previous => ({
            type: "LOBBY", ...data,
            confirmation: previous.confirmation && data.canStart && data.pendingNames.length
              ? data.pendingNames : undefined,
          }));
          break;
        case "REPLAY_PREVIEW":
          setGame((previous) => previous.type === "CONFIGURING"
            ? { ...previous, preview: { ...data.preview, key: data.key } } : previous);
          break;
        case "REPLAY_START_CONFIRM":
          setGame((previous) => ({ ...previous, confirmation: data.names }));
          break;
        case "REPLAY_DECLINED":
          setGame({ type: "LEFT" });
          break;
        case "REPLAY_EXCLUDED":
          setGame({ type: "LEFT", notice: "Værten har startet en ny quiz uden dig." });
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
          const answerStart = data?.answerStart ?? data?.serverTime;
          if (!isRound(data)
            || !Number.isFinite(data.serverTime) || !Number.isFinite(answerStart) || !Number.isFinite(data.deadline)
            || answerStart < data.serverTime || data.deadline <= answerStart) {
            return interruptInvalidMessage();
          }
          const clockOffset = serverClockOffset ?? (data.serverTime - performance.now());
          const timing = { duration: data.deadline - answerStart, startTime: answerStart - clockOffset, endTime: data.deadline - clockOffset };
          setGame({ type, question: data.question, progress: data.progress, timing, presentation: data.presentation });
          break;
        }
        case "ANSWER_RECEIVED":
          setGame((previous) => previous.type === "QUESTION"
            ? { ...previous, answerRegistered: true, error: null } : previous);
          break;
        case "FEEDBACK": {
          const { correctAnswerId, correct, nextAction, opponentAnswers = [] } = data ?? {};
          const nextLabel = nextLabels[nextAction];
          if (!isId(correctAnswerId) || typeof correct !== "boolean" || typeof nextLabel !== "string") {
            return interruptInvalidMessage();
          }
          if (!Array.isArray(opponentAnswers) || opponentAnswers.some(answer =>
            typeof answer?.name !== "string" || (answer.answerId !== null && !isId(answer.answerId)))) {
            return interruptInvalidMessage();
          }
          setGame((previous) => ({ ...previous, feedback: { correctAnswerId, correct, opponentAnswers }, nextLabel }));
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
        if (previous.type === "LEFT" || previous.type === "INTERRUPTED"
          || (previous.type === "QUIZ_FINISHED" && !previous.invited)) return previous;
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

  useEffect(() => {
    if (game.type === "LEFT") onLeave(game.notice);
  }, [game.type, game.notice, onLeave]);

  function leaveRoom() {
    socketRef.current?.close();
    onLeave();
  }

  const sendCommand = useCallback((command) => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(command);
    return true;
  }, []);

  const previewReplay = useCallback((key) => {
    sendCommand("REPLAY_PREVIEW:" + JSON.stringify({ key, settings: JSON.parse(key) }));
  }, [sendCommand]);

  function configureReplay(settings) {
    if (sendCommand("REPLAY_CONFIGURE:" + JSON.stringify(settings))) {
      setGame(previous => ({ ...previous, submitting: true, error: null }));
    }
  }

  function startQuiz(skipPending = false) {
    if (sendCommand(skipPending ? "START_WITHOUT_PENDING" : "START")) {
      setGame((previous) => ({ ...previous, error: null, confirmation: undefined }));
    }
  }

  function submitAnswer(answerId) {
    if (sendCommand("ANSWER:" + answerId)) {
      setGame((previous) => ({ ...previous, selectedAnswerId: answerId }));
    }
  }

  if (game.type === "INTERRUPTED") {
    return <QuizInterrupted message={game.message} onHome={onLeave} />;
  }

  if (game.type === "LEFT") return null;

  if (game.type === "CONFIGURING") {
    return <QuizConfiguration replay error={game.error} submitting={game.submitting} onLeave={leaveRoom}
      onStart={configureReplay} onPreview={previewReplay} preview={game.preview} />;
  }

  if (game.type === "LEADERBOARD" || game.type === "QUIZ_FINISHED") {
    return (
      <MultiplayerLeaderboard
        players={game.rows}
        progress={game.progress}
        error={game.error}
        onContinue={isHost && game.type === "LEADERBOARD" ? () => sendCommand("CONTINUE") : undefined}
        onReplay={isHost && game.type === "QUIZ_FINISHED" ? () => sendCommand("REPLAY") : undefined}
        onAcceptReplay={game.invited ? () => sendCommand("REPLAY_ACCEPT") : undefined}
        onDeclineReplay={game.invited ? () => sendCommand("REPLAY_DECLINE") : undefined}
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
        key={game.progress.current}
        question={game.question}
        progress={game.progress}
        onAnswer={submitAnswer}
        onLeave={leaveRoom}
        leaveRole={leaveRole}
        timing={game.timing}
        presentation={game.presentation}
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
    <LobbyWaitingRoom roomCode={room.roomCode} participants={game.participants ?? []} avatarIds={game.avatarIds}
      numberOfQuestions={game.numberOfQuestions ?? room.numberOfQuestions} scoringMode={game.scoringMode ?? room.scoringMode}
      isHost={isHost} canStart={game.canStart === true} connecting={game.type === "CONNECTING"}
      pendingNames={game.pendingNames} configuring={game.configuring}
      confirmation={game.confirmation}
      onCancelConfirmation={() => setGame(previous => ({ ...previous, confirmation: undefined }))}
      onConfirmStart={() => startQuiz(true)}
      error={game.error} onStart={() => startQuiz()} onLeave={leaveRoom} />
  );
}

function ReplayStartDialog({ names, onCancel, onConfirm }) {
  const dialog = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={`${dialogStyles.dialog} ${dialogStyles.roomDialog}`}
      aria-labelledby={titleId} aria-describedby={descriptionId} onClose={onCancel}>
      <h2 id={titleId}>Ikke alle har svaret endnu</h2>
      <p id={descriptionId}>{new Intl.ListFormat("da").format(names)} har endnu ikke svaret på invitationen.</p>
      <p>Vil du starte quizzen uden dem?</p>
      <div className={dialogStyles.actions}>
        <button className={screen.secondary} onClick={onCancel} autoFocus>Vent</button>
        <button onClick={onConfirm}>Start alligevel</button>
      </div>
    </dialog>
  );
}

export function LobbyWaitingRoom({ roomCode, participants, numberOfQuestions, scoringMode, isHost, canStart, connecting, error,
  onStart, onLeave, pendingNames = [], avatarIds = {}, configuring = false, confirmation, onCancelConfirmation, onConfirmStart }) {
  const scoring = scoringModes.find(({ value }) => value === scoringMode);

  useEffect(() => {
    document.body.scrollTo(0, 0);
  }, []);

  return (
    <>
      <header className={screen.lobbyToolbar}>
        <LeaveQuizButton onLeave={onLeave} role={isHost ? "host" : "participant"} disabled={connecting} inRoom />
      </header>

      <main className={screen.lobby}>
        <h2>Er alle klar?</h2>
        <div className={screen.lobbyRoom}>
          <p className={screen.roomCode}>Rumkode <strong>{String(roomCode ?? "").split("").map((digit, index) => (
            <span key={index}>{digit}</span>
          ))}</strong></p>
          <p>Del koden med de andre</p>
          {!configuring && Number.isInteger(numberOfQuestions) && numberOfQuestions > 0 && scoring && (
            <p className={screen.lobbySummary}>
              <span className={screen.lobbyInfo}>
                <span className={screen.lobbyInfoIcon} aria-hidden="true">📝</span>
                <span>{numberOfQuestions} spørgsmål</span>
              </span>
              <span className={screen.lobbyInfo}>
                <span className={screen.lobbyInfoIcon} aria-hidden="true">{scoring.emoji}</span>
                <span>{scoring.label}</span>
              </span>
            </p>
          )}
        </div>

        <div className={screen.lobbyParticipants}>
          <h3>Deltagere ({participants.length})</h3>
          <ul className={screen.players} role="list">
            {participants.map((participant, index) => (
              <li key={participant} className={pendingNames.includes(participant) ? screen.pendingPlayer : undefined}>
                <span><PlayerName name={participant} avatarId={avatarIds?.[participant]} /></span>
                {pendingNames.includes(participant) && <span className={screen.pendingAnswer}>⏳ Afventer svar</span>}
                {index === 0 && (
                  <svg className={screen.hostCrown} viewBox="0 0 24 24" stroke="currentColor"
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
              {!canStart && participants.length < 2 && (
                <p className={screen.lobbyWaiting}>Vi venter på flere <span className={screen.waitingPhrase}>spillere <span className={screen.waitingDots} aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span></p>
              )}
            </>
          ) : (
            <p className={screen.lobbyWaiting}>{configuring ? "Værten gør en ny quiz klar …" : "Venter på, at værten starter quizzen…"}</p>
          )}
          {error && <p className={screen.error} role="alert">{error}</p>}
        </div>
      </main>
      {confirmation?.length > 0 && (
        <ReplayStartDialog names={confirmation} onCancel={onCancelConfirmation} onConfirm={onConfirmStart} />
      )}
    </>
  );
}

export default LobbyScreen;
