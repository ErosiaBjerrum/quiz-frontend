import { useState, useEffect, useRef } from "react";
import QuestionScreen from "./QuestionScreen";
import FeedbackScreen from "./FeedbackScreen";
import { API_URL, WS_URL } from "../backendConfig";
import screen from "./Screen.module.css";

const leaveConnectionError = "Forbindelsen til quizzen er afbrudt.";

function LobbyScreen({ room, onLeave }) {
  const { sessionId, username, totalQuestions } = room;
  const [participants, setParticipants] = useState([]);
  const socketRef = useRef(null);
  const leaveRequest = useRef(null);
  const [question, setQuestion] = useState(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [answerAccepted, setAnswerAccepted] = useState(false);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [scoreboard, setScoreboard] = useState({ totals: {}, pointsEarned: null });
  const [finished, setFinished] = useState(false);
  const [hostLeft, setHostLeft] = useState(false);
  const progress = { current: questionNumber, total: totalQuestions };

  useEffect(() => {
    let participantRequest = 0;

    function loadParticipants() {
      const request = ++participantRequest;
      fetch(
        `${API_URL}/quizzes/rooms/${sessionId}/participants`,
      )
        .then((response) => response.json())
        .then((names) => {
          if (request !== participantRequest || !Array.isArray(names)) return;
          setParticipants(names);
          setScoreboard((previous) => ({
            ...previous,
            totals: Object.fromEntries(Object.entries(previous.totals).filter(([name]) => names.includes(name))),
          }));
        })
        .catch(console.error);
    }

    loadParticipants();

    const socket = new WebSocket(
      `${WS_URL}/ws/quiz/${sessionId}`,
    );

    socketRef.current = socket;

    socket.onmessage = (event) => {
      console.log("WebSocket:", event.data);

      if (event.data === "PARTICIPANTS_UPDATED") {
        loadParticipants();
      } else if (event.data === "QUIZ_LEFT") {
        leaveRequest.current?.();
      } else if (event.data === "LEAVE_FAILED") {
        leaveRequest.current?.(new Error("Quizzen kunne ikke forlades. Prøv igen."));
      } else if (event.data === "HOST_LEFT") {
        setHostLeft(true);
      } else if (event.data === "QUIZ_FINISHED") {
        setFinished(true);
      } else if (event.data === "ANSWER_RECEIVED") {
        setAnswerAccepted(true);
      } else if (event.data.startsWith("CORRECT_ANSWER:")) {
        setCorrectAnswer(event.data.substring(15));
      } else if (event.data.startsWith("{")) {
        const data = JSON.parse(event.data);

        if (data.id && Array.isArray(data.answers)) {
          setQuestion(data);
          setQuestionNumber((previous) => previous + 1);
          setHasAnswered(false);
          setAnswerAccepted(false);
          setCorrectAnswer(null);
          setScoreboard((previous) => ({ ...previous, pointsEarned: null }));
        } else {
          // The server sends cumulative totals, so use their change for round feedback.
          setScoreboard(({ totals }) => {
            const previousScore = Object.hasOwn(totals, username) ? totals[username] : 0;
            return {
              totals: data,
              pointsEarned: typeof data[username] === "number" ? data[username] - previousScore : null,
            };
          });
        }
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket-fejl:", error);
    };

    socket.onclose = () => leaveRequest.current?.(new Error(leaveConnectionError));

    return () => {
      participantRequest++;
      socket.onmessage = null;
      socket.onclose = null;
      leaveRequest.current?.(new Error(leaveConnectionError));
      socket.close();
    };
  }, [sessionId, username]);

  async function leaveRoom() {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) {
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
        socket.send(`LEAVE:${room.participantToken}`);
      } catch {
        complete(new Error(leaveConnectionError));
      }
    });
    onLeave();
  }

  function startMultiplayerQuiz() {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(`START:${room.participantToken}`);
    }
  }

  function nextMultiplayerQuestion() {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(`NEXT:${room.participantToken}`);
    }
  }

  function submitMultiplayerAnswer(answerId) {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(`ANSWER:${room.participantToken}:${answerId}`);
      setHasAnswered(true);
    }
  }

  if (hostLeft) {
    return (
      <main className={screen.quizInterrupted}>
        <h2>Quizzen er afbrudt</h2>
        <p role="status">Værten har forladt quizzen.</p>
        <button className={screen.compactActions} onClick={onLeave}>Til forsiden</button>
      </main>
    );
  }

  if (finished) {
    return (
      <main>
        <h2>Quiz afsluttet!</h2>
        <h3>Endelig pointstilling</h3>

        <ol className={screen.leaderboard}>
          {Object.entries(scoreboard.totals)
            .sort((a, b) => b[1] - a[1])
            .map(([name, score]) => (
              <li key={name}>
                <span>{name}</span> <strong>{score} point</strong>
              </li>
            ))}
        </ol>
      </main>
    );
  }

  if (correctAnswer !== null) {
    const { pointsEarned } = scoreboard;
    const correct = pointsEarned != null && (answerAccepted || pointsEarned > 0) ? pointsEarned > 0 : null;

    return (
      <FeedbackScreen
        feedback={{ correct, correctAnswer, pointsEarned }}
        progress={progress}
        onNext={room.isHost ? nextMultiplayerQuestion : undefined}
      />
    );
  }

  if (question) {
    return (
      <QuestionScreen
        question={question}
        progress={progress}
        onAnswer={submitMultiplayerAnswer}
        onLeave={leaveRoom}
        leaveRole={room.isHost ? "host" : "participant"}
        hasAnswered={hasAnswered}
      />
    );
  }

  return (
    <main>
      <h2>Multiplayer-lobby</h2>

      <p className={screen.roomCode}>Rumkode <strong>{room.roomCode}</strong></p>
      <p className={screen.session}>Session ID: {room.sessionId}</p>

      <h3>Deltagere ({participants.length})</h3>

      <ul className={screen.players}>
        {participants.map((participant, index) => (
          <li key={index}>{participant}</li>
        ))}
      </ul>

      {room.isHost && (
        <button onClick={startMultiplayerQuiz}>Start quiz</button>
      )}
    </main>
  );
}

export default LobbyScreen;
