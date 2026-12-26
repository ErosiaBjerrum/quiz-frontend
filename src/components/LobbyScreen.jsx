import { useEffect, useRef, useCallback, useId, useState } from "react";
import QuestionScreen from "./QuestionScreen";
import MultiplayerLeaderboard from "./MultiplayerLeaderboard";
import LeaveQuizButton from "./LeaveQuizButton";
import QuizInterrupted from "./QuizInterrupted";
import QuizConfiguration from "./QuizConfiguration";
import TeamSetup from "./TeamSetup";
import { prepareTeams, startCommand } from "./teamAssignments";
import { PlayerName } from "./Avatar";
import screen from "./Screen.module.css";
import countdownStyles from "./StartCountdown.module.css";
import dialogStyles from "./LeaveQuizButton.module.css";
import useWakeLock from "./useWakeLock";
import useQuizConnection from "./useQuizConnection";
import ConnectionNotice from "./ConnectionNotice";
import CategoryCatalogButton from "./CategoryCatalogButton";
import Button from "./Button";
import Icon from "./Icon";
import { theme } from "../theme";

function LobbyScreen({ room: initialRoom, onLeave }) {
  const { room, game, setGame, presence, connected, sendCommand, leaveRoom } = useQuizConnection(initialRoom);
  const isHost = presence.isHost ?? room.isHost;
  useWakeLock(["COUNTDOWN", "QUESTION", "LEADERBOARD"].includes(game.type));
  const leaveRole = isHost ? "host" : "participant";
  const presentedRound = game.type === "QUESTION" ? game.progress.current : null;
  const answerStart = game.timing?.startTime;
  const notice = <ConnectionNotice connected={connected} presence={presence}
    onContinueAlone={() => sendCommand("SOLO_CONTINUE")} onEndQuiz={() => sendCommand("SOLO_END")}
    onLeave={game.type === "COUNTDOWN" || game.invited ? leaveRoom : undefined} leaveRole={leaveRole} />;
  const waitingForHost = presence.hostDeadline !== undefined;

  useEffect(() => {
    if (!presentedRound || !connected) return;
    const timeout = setTimeout(() => sendCommand("PRESENTED:" + presentedRound),
      Math.max(0, answerStart - performance.now()));
    return () => clearTimeout(timeout);
  }, [presentedRound, answerStart, connected, sendCommand]);

  useEffect(() => {
    if (game.type === "LEFT") onLeave(game.notice);
  }, [game.type, game.notice, onLeave]);

  const previewReplay = useCallback((key) => {
    if (connected) sendCommand("REPLAY_PREVIEW:" + JSON.stringify({ key, settings: JSON.parse(key) }));
  }, [connected, sendCommand]);

  function configureReplay(settings) {
    if (sendCommand("REPLAY_CONFIGURE:" + JSON.stringify(settings))) {
      setGame(previous => ({ ...previous, submitting: true, error: null }));
    }
  }

  function startQuiz(teams, skipPending = false) {
    if (sendCommand(startCommand(teams, skipPending))) {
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
    return <QuizConfiguration replay error={game.error} submitting={game.submitting || !connected} onLeave={leaveRoom} connectionNotice={notice}
      onStart={configureReplay} onPreview={previewReplay} preview={game.preview} />;
  }

  if (game.type === "LEADERBOARD" || game.type === "QUIZ_FINISHED") {
    return (
      <MultiplayerLeaderboard
        players={game.rows}
        progress={game.progress}
        error={game.error}
        connectionNotice={notice}
        actionsDisabled={!connected || presence.soloChoice}
        waitingForHost={waitingForHost || !connected}
        soloChoice={presence.soloChoice}
        leaveRole={leaveRole}
        onContinue={isHost && game.type === "LEADERBOARD" ? () => sendCommand("CONTINUE") : undefined}
        onReplay={isHost && game.type === "QUIZ_FINISHED" ? () => sendCommand("REPLAY") : undefined}
        onAcceptReplay={game.invited ? () => sendCommand("REPLAY_ACCEPT") : undefined}
        onDeclineReplay={game.invited ? () => sendCommand("REPLAY_DECLINE") : undefined}
        onHome={leaveRoom}
      />
    );
  }

  if (game.type === "COUNTDOWN") {
    return (
      <div className={countdownStyles.countdown} role="status">
        <div className={countdownStyles.countdownNumber}><span key={game.seconds}>{game.seconds}</span></div>
        <div className={countdownStyles.connectionNotice}>{notice}</div>
      </div>
    );
  }

  if (game.type === "QUESTION") {
    return (
      <QuestionScreen multiplayer
        key={`${room.sessionId}-${game.progress.current}`}
        question={game.question}
        progress={game.progress}
        teamNumber={game.teamNumber}
        teamName={game.teamName}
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
        connectionNotice={notice}
        connectionLocked={!connected}
        nextDisabled={!connected || presence.soloChoice}
        waitingForHost={waitingForHost}
        soloChoice={presence.soloChoice}
        onNext={isHost ? () => sendCommand("NEXT") : undefined}
      />
    );
  }

  return (
    <LobbyWaitingRoom key={isHost && game.teamCount ? room.sessionId : "waiting"}
      roomCode={room.roomCode} participants={game.participants ?? []} avatarIds={game.avatarIds}
      numberOfQuestions={game.numberOfQuestions ?? room.numberOfQuestions}
      teamCount={game.teamCount ?? room.teamCount}
      teamNames={game.teamNames} participantIds={game.participantIds} previousTeams={room.previousTeams}
      disconnectedNames={presence.disconnectedNames}
      isHost={isHost} canStart={connected && game.canStart === true} connecting={!connected}
      connectionNotice={notice} hostPresent={!waitingForHost}
      pendingNames={game.pendingNames} configuring={game.configuring}
      confirmation={game.confirmation}
      onCancelConfirmation={() => setGame(previous => ({ ...previous, confirmation: undefined }))}
      error={game.error} onStart={startQuiz} onLeave={leaveRoom} />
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
    <dialog ref={dialog} className={`${dialogStyles.gameDialog} ${theme.dialog}`}
      aria-labelledby={titleId} aria-describedby={descriptionId} onClose={onCancel}>
      <h2 id={titleId}>Ikke alle har svaret endnu</h2>
      <p id={descriptionId}>{new Intl.ListFormat("da").format(names)} har endnu ikke svaret på invitationen.</p>
      <p>Vil du starte quizzen uden dem?</p>
      <div className={dialogStyles.gameActions}>
        <Button variant="secondary" onClick={onCancel} autoFocus>Vent</Button>
        <Button onClick={onConfirm}>Start alligevel</Button>
      </div>
    </dialog>
  );
}

export function LobbyWaitingRoom({ roomCode, participants, numberOfQuestions, isHost, canStart, connecting, error, connectionNotice, hostPresent = true,
  teamCount, teamNames, participantIds, previousTeams, disconnectedNames = [],
  onStart, onLeave, pendingNames = [], avatarIds = {}, configuring = false, confirmation, onCancelConfirmation }) {
  const [draft, setDraft] = useState({ names: teamNames, assignments: previousTeams ?? {} });
  const editingTeams = Boolean(isHost && teamCount && participantIds);
  const { teams, problem } = editingTeams
    ? prepareTeams(draft, participants, participantIds, pendingNames, disconnectedNames)
    : {};
  const startEnabled = canStart && !connecting && (!teamCount || Boolean(teams));

  // The lobby omits reserved players until they reconnect or their reservation expires.
  if (editingTeams && !disconnectedNames.length) {
    const ids = Object.values(participantIds);
    const choices = Object.entries(draft.assignments);
    const current = choices.filter(([id]) => ids.includes(Number(id)));
    if (current.length !== choices.length) setDraft({ ...draft, assignments: Object.fromEntries(current) });
  }

  useEffect(() => {
    document.body.scrollTo(0, 0);
  }, []);

  return (
    <>
      <header className={screen.quizToolbar}>
        <LeaveQuizButton onLeave={onLeave} role={isHost ? "host" : "participant"} inRoom />
      </header>

      <main className={screen.lobby}>
        <div className={`${theme.surface} ${theme.panel} ${screen.lobbyRoom}`}>
          <p className={screen.roomCode}>Rumkode <strong>{String(roomCode ?? "").split("").map((digit, index) => (
            <span key={index}>{digit}</span>
          ))}</strong></p>
          {!configuring && Number.isInteger(numberOfQuestions) && numberOfQuestions > 0 && (
            <p className={screen.lobbyInfo}>
              <Icon className={screen.lobbyInfoIcon} name="question" />
              <span>{numberOfQuestions} spørgsmål{teamCount && ` · ${teamCount} hold`}</span>
            </p>
          )}
        </div>

        {connectionNotice}
        {editingTeams ? (
          <TeamSetup draft={draft} onChange={setDraft} participants={participants} participantIds={participantIds}
            pendingNames={pendingNames} avatarIds={avatarIds} />
        ) : (
          <div className={screen.lobbyParticipants}>
            <h3>Deltagere ({participants.length})</h3>
            <ul className={screen.players} role="list">
              {participants.map((participant, index) => (
                <li key={participant} className={`${theme.surface} ${pendingNames.includes(participant) ? screen.pendingPlayer : ""}`}>
                  <span><PlayerName name={participant} avatarId={avatarIds?.[participant]} /></span>
                  {pendingNames.includes(participant) && <span className={screen.pendingAnswer}><Icon name="hourglass" />Afventer svar</span>}
                  {index === 0 && !connecting && hostPresent && (
                    <Icon name="crown" className={screen.hostCrown} label="Vært" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={screen.lobbyStart}>
          {!isHost && <CategoryCatalogButton />}
          {isHost ? (
            <>
              <Button onClick={() => onStart(teams)} disabled={!startEnabled}>Start quiz</Button>
              {!connecting && problem && <p className={screen.lobbyWaiting} role="status">{problem}</p>}
              {!connecting && !teamCount && !canStart && participants.length < 2 && (
                <p className={screen.lobbyWaiting}>Vi venter på flere <span className={screen.waitingPhrase}>spillere <span className={screen.waitingDots} aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span></p>
              )}
            </>
          ) : !connecting && hostPresent && (
            <p className={screen.lobbyWaiting}>{configuring ? "Værten gør en ny quiz klar …" : "Venter på, at værten starter quizzen…"}</p>
          )}
          {error && <p className={screen.error} role="alert">{error}</p>}
        </div>
      </main>
      {confirmation?.length > 0 && startEnabled && (
        <ReplayStartDialog names={confirmation} onCancel={onCancelConfirmation} onConfirm={() => onStart(teams, true)} />
      )}
    </>
  );
}

export default LobbyScreen;
