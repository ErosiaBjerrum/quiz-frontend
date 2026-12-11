import { useState, useEffect, useRef } from "react";
import QuestionScreen from "./QuestionScreen";
import MultiplayerLeaderboard from "./MultiplayerLeaderboard";
import LeaveQuizButton from "./LeaveQuizButton";
import QuizInterrupted from "./QuizInterrupted";
import { API_URL, WS_URL } from "../backendConfig";
import screen from "./Screen.module.css";
import countdownStyles from "./StartCountdown.module.css";

const leaveConnectionError = "Forbindelsen til quizzen er afbrudt.";

function LobbyScreen({ room, onLeave }) {
  const { sessionId, participantToken, totalQuestions } = room;
  const [participants, setParticipants] = useState([]);
  const socketRef = useRef(null);
  const leaveRequest = useRef(null);
  const [connected, setConnected] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [question, setQuestion] = useState(null);
  const [questionTiming, setQuestionTiming] = useState(null);
  const [selectedAnswerId, setSelectedAnswerId] = useState(null);
  const [answerRegistered, setAnswerRegistered] = useState(false);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [correctAnswerId, setCorrectAnswerId] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [finalScores, setFinalScores] = useState(null);
  const [interruptionMessage, setInterruptionMessage] = useState("");
  const progress = { current: questionNumber, total: totalQuestions };
  const needsPlayers = participants.length < 2;
  const canStart = room.isHost && connected && !needsPlayers;

  useEffect(() => {
    let participantRequest = 0;
    let clockRequestedAt;
    let serverClockOffset;

    function loadParticipants() {
      const request = ++participantRequest;
      fetch(
        `${API_URL}/quizzes/rooms/${sessionId}/participants`,
        { headers: { "X-Quiz-Token": participantToken } },
      )
        .then((response) => response.ok ? response.json() : null)
        .then((names) => {
          if (request !== participantRequest || !Array.isArray(names)) return;
          setParticipants(names);
        })
        .catch(console.error);
    }

    const socket = new WebSocket(
      `${WS_URL}/ws/quiz/${sessionId}`,
    );

    socketRef.current = socket;

    socket.onopen = () => socket.send(`AUTH:${participantToken}`);
    socket.onmessage = (event) => {
      if (event.data === "READY") {
        clockRequestedAt = performance.now();
        socket.send("CLOCK");
        setConnected(true);
        loadParticipants();
      } else if (event.data.startsWith("CLOCK:")) {
        const serverTime = Number(event.data.slice("CLOCK:".length));
        if (Number.isFinite(serverTime) && clockRequestedAt !== undefined) {
          serverClockOffset = serverTime - (clockRequestedAt + performance.now()) / 2;
        }
      } else if (event.data === "PARTICIPANTS_UPDATED") {
        loadParticipants();
      } else if (event.data === "QUIZ_LEFT") {
        leaveRequest.current?.();
      } else if (event.data === "LEAVE_FAILED") {
        leaveRequest.current?.(new Error("Quizzen kunne ikke forlades. Prøv igen."));
      } else if (event.data === "HOST_LEFT") {
        setInterruptionMessage("Værten har forladt quizzen.");
      } else if (event.data === "NOT_ENOUGH_PLAYERS") {
        setInterruptionMessage("Der er ikke længere nok spillere til at fortsætte quizzen");
      } else if (event.data.startsWith("QUIZ_FINISHED:")) {
        setFinalScores(JSON.parse(event.data.slice("QUIZ_FINISHED:".length)));
      } else if (event.data.startsWith("LEADERBOARD:")) {
        setLeaderboard(JSON.parse(event.data.slice("LEADERBOARD:".length)));
      } else if (event.data === "ANSWER_RECEIVED") {
        setAnswerRegistered(true);
      } else if (event.data.startsWith("COUNTDOWN:")) {
        const digit = Number(event.data.slice("COUNTDOWN:".length));
        if (Number.isInteger(digit) && digit >= 1 && digit <= 5) {
          setCountdown(digit);
        }
      } else if (event.data.startsWith("CORRECT_ANSWER_ID:")) {
        setCorrectAnswerId(Number(event.data.slice("CORRECT_ANSWER_ID:".length)));
      } else if (event.data.startsWith("{")) {
        const data = JSON.parse(event.data);

        if (data.id && Array.isArray(data.answers)) {
          const duration = data.deadline - data.serverTime;
          const clockOffset = serverClockOffset ?? (data.serverTime - performance.now());
          setQuestionTiming(Number.isFinite(duration) && duration > 0
            ? { duration, endTime: data.deadline - clockOffset }
            : null);
          setCountdown(null);
          setLeaderboard(null);
          setQuestion(data);
          setQuestionNumber((previous) => previous + 1);
          setSelectedAnswerId(null);
          setAnswerRegistered(false);
          setCorrectAnswerId(null);
        }
      }
    };

    socket.onclose = () => {
      setConnectionLost(true);
      leaveRequest.current?.(new Error(leaveConnectionError));
    };

    return () => {
      participantRequest++;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      leaveRequest.current?.(new Error(leaveConnectionError));
      socket.close();
    };
  }, [sessionId, participantToken]);

  async function leaveRoom() {
    const socket = socketRef.current;
    if (!connected || socket?.readyState !== WebSocket.OPEN) {
      throw new Error(leaveConnectionError);
    }

    await new Promise((resolve, reject) => {
      function complete(error) {
        window.clearTimeout(timeout);
        leaveRequest.current = null;
        if (error) reject(error);
        else resolve();
      }

      const timeout = window.setTimeout(() => {
        complete(new Error("Serveren har ikke bekræftet afbrydelsen. Prøv igen."));
      }, 8000);
      leaveRequest.current = complete;
      try {
        socket.send("LEAVE");
      } catch {
        complete(new Error(leaveConnectionError));
      }
    });
    onLeave();
  }

  function startMultiplayerQuiz() {
    if (canStart && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send("START");
    }
  }

  function advanceMultiplayerQuiz(command) {
    if (connected && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(command);
    }
  }

  function submitMultiplayerAnswer(answerId) {
    if (connected && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(`ANSWER:${answerId}`);
      setSelectedAnswerId(answerId);
    }
  }

  if (interruptionMessage || (connectionLost && finalScores === null)) {
    return <QuizInterrupted message={interruptionMessage || leaveConnectionError} onHome={onLeave} />;
  }

  if (finalScores !== null || leaderboard !== null) {
    return (
      <MultiplayerLeaderboard
        scores={finalScores ?? leaderboard.scores}
        questions={finalScores === null ? leaderboard.questions : undefined}
        totalQuestions={totalQuestions}
        onContinue={room.isHost ? () => advanceMultiplayerQuiz("CONTINUE") : undefined}
        onHome={onLeave}
      />
    );
  }

  if (countdown !== null) {
    return (
      <div className={countdownStyles.countdown} role="status">
        <span key={countdown}>{countdown}</span>
      </div>
    );
  }

  const feedback = correctAnswerId !== null
    ? { correct: answerRegistered && selectedAnswerId === correctAnswerId, correctAnswerId }
    : null;

  if (question) {
    return (
      <QuestionScreen
        question={question}
        progress={progress}
        onAnswer={submitMultiplayerAnswer}
        onLeave={leaveRoom}
        leaveRole={room.isHost ? "host" : "participant"}
        timing={questionTiming}
        selectedAnswerId={selectedAnswerId}
        showAnswerStatus={answerRegistered && feedback === null}
        hasAnswered={selectedAnswerId !== null || feedback !== null}
        showDifficultyPoints={false}
        feedback={feedback}
        nextLabel={questionNumber % 5 === 0 && questionNumber < totalQuestions ? "Vis pointtavle" : undefined}
        onNext={room.isHost ? () => advanceMultiplayerQuiz("NEXT") : undefined}
        waitingForHost={!room.isHost}
      />
    );
  }

  return (
    <main className={screen.lobby}>
      <LeaveQuizButton onLeave={leaveRoom} role={room.isHost ? "host" : "participant"} disabled={!connected} />

      <h2>Quizlobby</h2>
      <div className={screen.lobbyRoom}>
        <p className={screen.roomCode}>Rumkode <strong>{room.roomCode}</strong></p>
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
        {room.isHost ? (
          <>
            <button onClick={startMultiplayerQuiz} disabled={!canStart}>Start quiz</button>
            {needsPlayers && (
              <p className={screen.lobbyWaiting}>Der skal være mindst 2 spillere for at starte</p>
            )}
          </>
        ) : (
          <p className={screen.lobbyWaiting}>Venter på, at værten starter quizzen…</p>
        )}
      </div>
    </main>
  );
}

export default LobbyScreen;
