import { isMultiplayerNameValid } from "../quizSettings.js";

export function prepareTeams({ names, assignments }, participants, participantIds, pendingNames, disconnectedNames) {
  const teams = names.map((value, index) => ({
    number: index + 1,
    name: value.trim(),
    participantIds: [],
  }));

  if (teams.some(team => !isMultiplayerNameValid(team.name) || /\p{Cc}/u.test(team.name))) {
    return { problem: "Giv hvert hold et navn på 1–15 tegn uden kontroltegn." };
  }
  if (new Set(teams.map(team => team.name.toLowerCase())).size !== teams.length) {
    return { problem: "Holdene skal have forskellige navne." };
  }
  if (disconnectedNames.length) {
    return { problem: "Vent på gentilslutning eller udløb af de reserverede pladser." };
  }

  const ready = participants.filter(name => !pendingNames.includes(name));
  if (ready.length < teams.length) {
    return { problem: `Der skal være mindst ${teams.length} spillere klar.` };
  }
  for (const name of ready) {
    const id = participantIds[name];
    const team = teams[assignments[id] - 1];
    if (!team) return { problem: "Vælg et hold til alle spillere." };
    team.participantIds.push(id);
  }
  if (teams.some(team => !team.participantIds.length)) {
    return { problem: "Hvert hold skal have mindst én spiller." };
  }
  return { teams };
}

export function startCommand(teams, skipPending) {
  const command = skipPending ? "START_WITHOUT_PENDING" : "START";
  return teams ? command + ":" + JSON.stringify({ teams }) : command;
}
