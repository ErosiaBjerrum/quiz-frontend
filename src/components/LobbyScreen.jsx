import { useState, useEffect, useRef } from "react";
import QuestionScreen from "./QuestionScreen";
import { API_URL, WS_URL } from "../backendConfig";

function LobbyScreen({ room }) {
  const [participants, setParticipants] = useState([]);
  const socketRef = useRef(null);
  const [question, setQuestion] = useState(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [scoreboard, setScoreboard] = useState({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    function loadParticipants() {
      fetch(
        `${API_URL}/quizzes/rooms/${room.sessionId}/participants`,
      )
        .then((response) => response.json())
        .then(setParticipants)
        .catch(console.error);
    }

    loadParticipants();

    const socket = new WebSocket(
      `${WS_URL}/ws/quiz/${room.sessionId}`,
    );

    socketRef.current = socket;

    socket.onmessage = (event) => {
      console.log("WebSocket:", event.data);

      if (event.data === "PARTICIPANTS_UPDATED") {
        loadParticipants();
      } else if (event.data === "QUIZ_FINISHED") {
        setFinished(true);
      } else if (event.data.startsWith("CORRECT_ANSWER:")) {
        setCorrectAnswer(event.data.substring(15));
      } else if (event.data.startsWith("{")) {
        const data = JSON.parse(event.data);

        if (data.id && Array.isArray(data.answers)) {
          setQuestion(data);
          setHasAnswered(false);
          setCorrectAnswer(null);
        } else {
          setScoreboard(data);
        }
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket-fejl:", error);
    };

    return () => socket.close();
  }, [room.sessionId]);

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

  if (finished) {
    return (
      <div>
        <h2>Quiz afsluttet!</h2>
        <h3>Endelig pointstilling</h3>

        {Object.entries(scoreboard)
          .sort((a, b) => b[1] - a[1])
          .map(([name, score], index) => (
            <p key={name}>
              {index + 1}. {name}: {score} point
            </p>
          ))}
      </div>
    );
  }

  if (correctAnswer !== null) {
    return (
      <div>
        <h2>Runden er afsluttet</h2>
        <p>Korrekt svar: {correctAnswer}</p>

        <h3>Pointstilling</h3>

        {Object.entries(scoreboard).map(([name, score]) => (
          <p key={name}>
            {name}: {score} point
          </p>
        ))}

        {room.isHost && (
          <button onClick={nextMultiplayerQuestion}>Næste spørgsmål</button>
        )}
      </div>
    );
  }

  if (question) {
    return (
      <QuestionScreen
        question={question}
        onAnswer={submitMultiplayerAnswer}
        hasAnswered={hasAnswered}
      />
    );
  }

  return (
    <div>
      <h2>Multiplayer-lobby</h2>

      <p>Rumkode: {room.roomCode}</p>
      <p>Session ID: {room.sessionId}</p>

      <h3>Deltagere ({participants.length})</h3>

      {participants.map((participant, index) => (
        <p key={index}>{participant}</p>
      ))}

      {room.isHost && (
        <button onClick={startMultiplayerQuiz}>Start quiz</button>
      )}
    </div>
  );
}

export default LobbyScreen;
