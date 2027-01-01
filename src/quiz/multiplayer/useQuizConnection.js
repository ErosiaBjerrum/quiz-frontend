import { useState, useEffect, useRef, useCallback } from "react";
import { WS_URL } from "../../backendConfig";
import { accountAlreadyInRoomError } from "../quizSettings";
import { applyMultiplayerError } from "../quizData";
import { clearQuizRoom, saveQuizRoom } from "./quizRoomStorage";
import { readGame, readFeedback } from "./quizConnectionData";

// Browser JavaScript cannot observe the server's WebSocket pings.
export function createConnectionTimer(sendCheck, reconnect) {
  let timer;

  function cancel() {
    clearTimeout(timer);
  }

  function expectReply() {
    cancel();
    timer = setTimeout(reconnect, 10_000);
  }

  function scheduleCheck() {
    cancel();
    timer = setTimeout(() => {
      if (sendCheck()) expectReply();
    }, 15_000);
  }

  return { cancel, expectReply, scheduleCheck };
}

export default function useQuizConnection(initialRoom) {
  const [room, setRoom] = useState(initialRoom);
  const [game, setGame] = useState({ type: "CONNECTING" });
  const [presence, setPresence] = useState({});
  const [connected, setConnected] = useState(false);
  const connection = useRef(null);
  const roomRef = useRef(initialRoom);

  useEffect(() => {
    let active = true;
    let socket;
    let retryTimer;
    let leaveTimer;
    let attempts = 0;
    let ready = false;
    let leaving = false;
    let clockOffset;
    let requestedAt;
    const timer = createConnectionTimer(() => document.visibilityState === "visible" && send("CLOCK"), reconnect);

    function stop(terminal) {
      active = false;
      ready = false;
      clearTimeout(retryTimer);
      clearTimeout(leaveTimer);
      timer.cancel();
      if (socket) {
        socket.onopen = socket.onmessage = socket.onclose = null;
        socket.close();
      }
      if (terminal) clearQuizRoom();
    }

    function finish(type, message) {
      stop(true);
      setConnected(false);
      setGame({ type, message, notice: message });
    }

    function send(command) {
      if (!active || !ready || leaving || socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(command);
      return true;
    }

    function leave() {
      if (!send("LEAVE")) return finish("LEFT");
      leaving = true;
      setConnected(false);
      clearQuizRoom();
      timer.cancel();
      leaveTimer = setTimeout(() => finish("LEFT"), 3000);
    }

    function updateRoom(details) {
      if (!details) return;
      roomRef.current = { ...roomRef.current, ...details };
      saveQuizRoom(roomRef.current);
      setRoom(roomRef.current);
      socket.send("SESSION_ACK");
    }

    function updatePresence(data) {
      const { serverTime, hostDeadline } = data;
      const localDeadline = hostDeadline === undefined ? undefined : performance.now() + Math.max(0, hostDeadline - serverTime);
      setPresence(previous => ({ ...data, newHost: data.newHost ?? previous.newHost,
        hostDeadline: localDeadline }));
    }

    function reconnect() {
      timer.cancel();
      // A stalled socket may never deliver a close event. Ignore any late events from it.
      const previous = socket;
      socket = null;
      previous.close();
      ready = false;
      setConnected(false);
      retryTimer = setTimeout(connect, Math.min(5000, 500 * 2 ** attempts++));
    }

    function synchronize() {
      if (!active || leaving) return;
      if (socket?.readyState === WebSocket.OPEN && ready) {
        ready = false;
        setConnected(false);
        requestedAt = performance.now();
        socket.send("SYNC");
        timer.expectReply();
      } else if (!socket || socket.readyState === WebSocket.CLOSED) connect();
    }

    function handleMessage(event) {
      const { type, data } = JSON.parse(event.data);
      if (type === "READY") {
        requestedAt = performance.now();
        socket.send("SYNC");
        timer.expectReply();
      } else if (type === "STATE") {
        const now = performance.now();
        clockOffset = data.presence.serverTime - (requestedAt === undefined ? now : (requestedAt + now) / 2);
        requestedAt = undefined;
        const restored = readGame(data.type, data.data, clockOffset);
        updateRoom(data.room);
        updatePresence(data.presence);
        setGame(restored);
        if (!leaving) timer.scheduleCheck();
        attempts = 0;
        ready = true;
        setConnected(true);
      } else if (type === "CLOCK") {
        if (ready && !leaving) timer.scheduleCheck();
      } else if (type === "PRESENCE") {
        updatePresence(data);
      } else if (type === "PARTICIPANTS_UPDATED") {
        const lobby = readGame("LOBBY", data);
        setGame(previous => previous.type === "LOBBY" ? { ...previous, ...lobby } : previous);
      } else if (type === "ERROR") {
        setGame(previous => ({ ...applyMultiplayerError(previous, data), submitting: false }));
      } else if (type === "REPLAY_CONFIGURATION" || type === "REPLAY_INVITATION") {
        updateRoom(data.room);
        setPresence(previous => ({ ...previous, newHost: undefined }));
        setGame(previous => type === "REPLAY_CONFIGURATION" ? { type: "CONFIGURING" }
          : { ...previous, invited: true, error: null });
      } else if (type === "REPLAY_LOBBY") {
        const lobby = readGame("LOBBY", data);
        setGame(previous => ({ ...lobby, confirmation: previous.confirmation && data.canStart && data.pendingNames.length
          ? data.pendingNames : undefined }));
      } else if (type === "REPLAY_PREVIEW") {
        setGame(previous => previous.type === "CONFIGURING" ? { ...previous, preview: { ...data.preview, key: data.key } } : previous);
      } else if (type === "REPLAY_START_CONFIRM") {
        setGame(previous => ({ ...previous, confirmation: data.names }));
      } else if (["LEFT", "REPLAY_DECLINED", "REPLAY_EXCLUDED"].includes(type)) {
        finish("LEFT", type === "REPLAY_EXCLUDED" ? "Værten har startet en ny quiz uden dig." : undefined);
      } else if (type === "ANSWER_RECEIVED") {
        setGame(previous => previous.type === "QUESTION" ? { ...previous, answerRegistered: true,
          selectedAnswerId: data.answerId ?? previous.selectedAnswerId, error: null } : previous);
      } else if (type === "FEEDBACK") {
        const feedback = readFeedback(data);
        setGame(previous => ({ ...previous, ...feedback }));
      } else if (["COUNTDOWN", "QUESTION", "LEADERBOARD", "QUIZ_FINISHED"].includes(type)) {
        setGame(readGame(type, data, clockOffset ?? (data.serverTime - performance.now())));
        setPresence(previous => ({ ...previous, newHost: undefined }));
      } else if (type === "HOST_LEFT" || type === "NOT_ENOUGH_PLAYERS") {
        finish("INTERRUPTED", "Quizzen er afbrudt.");
      }
    }

    function connect() {
      if (!active || leaving) return;
      clearTimeout(retryTimer);
      ready = false;
      setConnected(false);
      const current = new WebSocket(`${WS_URL}/ws/quiz/${roomRef.current.sessionId}`);
      socket = current;
      timer.expectReply();
      current.onopen = () => {
        if (current !== socket || !active) return;
        requestedAt = performance.now();
        current.send("AUTH:" + roomRef.current.participantToken);
      };
      current.onmessage = event => {
        if (current !== socket || !active) return;
        try { handleMessage(event); }
        catch { finish("INTERRUPTED", "Serveren sendte ugyldige spildata."); }
      };
      current.onclose = ({ code, reason }) => {
        if (current !== socket || !active) return;
        if (leaving) return finish("LEFT");
        if (code === 4001) return finish("INTERRUPTED", "Din quizforbindelse er overtaget af en anden fane.");
        if (code === 1008) return finish("INTERRUPTED", reason === "ACCOUNT_ALREADY_IN_ROOM"
          ? accountAlreadyInRoomError : "Din deltagelse i quizzen er udløbet eller afsluttet.");
        if (code === 1011 && reason === "Quiz interrupted") {
          return finish("INTERRUPTED", "Quizzen blev afbrudt på grund af en serverfejl.");
        }
        reconnect();
      };
    }

    function whenVisible() {
      if (document.visibilityState === "visible") synchronize();
    }

    connection.current = { send, leave };
    document.addEventListener("visibilitychange", whenVisible);
    window.addEventListener("online", synchronize);
    window.addEventListener("pageshow", whenVisible);
    connect();
    return () => {
      stop(false);
      connection.current = null;
      document.removeEventListener("visibilitychange", whenVisible);
      window.removeEventListener("online", synchronize);
      window.removeEventListener("pageshow", whenVisible);
    };
  }, [initialRoom]);

  const sendCommand = useCallback(command => connection.current?.send(command) ?? false, []);
  const leaveRoom = useCallback(() => connection.current?.leave(), []);
  return { room, game, setGame, presence, connected, sendCommand, leaveRoom };
}
