import unluckyGuesser from "../../assets/results/unlucky-guesser.svg?no-inline";
import rustyQuizzer from "../../assets/results/rusty-quizzer.svg?no-inline";
import sofaProfessor from "../../assets/results/sofa-professor.svg?no-inline";
import quizNerd from "../../assets/results/quiz-nerd.svg?no-inline";
import walkingLexicon from "../../assets/results/walking-lexicon.svg?no-inline";
import quizGod from "../../assets/results/quiz-god.svg?no-inline";

const resultLevels = [
  {
    minimum: 0,
    title: "Den uheldige gætter",
    illustration: unluckyGuesser,
    description: "En forvirret figur trækker på skuldrene mellem svævende spørgsmålstegn.",
  },
  {
    minimum: 0.2,
    title: "Den rustne quizzer",
    illustration: rustyQuizzer,
    description: "En smilende robot med rustpletter, antenne og gribekløer.",
  },
  {
    minimum: 0.4,
    title: "Sofaprofessoren",
    illustration: sofaProfessor,
    description: "En professor med briller og kaffekop slapper af i en sofa.",
  },
  {
    minimum: 0.6,
    title: "Quiznørden",
    illustration: quizNerd,
    description: "En begejstret quiznørd med store briller jubler bag en stak bøger.",
  },
  {
    minimum: 0.8,
    title: "Det omvandrende leksikon",
    illustration: walkingLexicon,
    description: "Et smilende leksikon spadserer med små arme og ben.",
  },
  {
    minimum: 1,
    title: "Quizguden",
    illustration: quizGod,
    description: "En gudefigur med kappe og gylden glorie bærer en enorm hjerne.",
  },
];

export function getSingleplayerResult(score, maxScore) {
  const pointShare = maxScore > 0 ? score / maxScore : 0;
  const level = resultLevels.findLast(({ minimum }) => (
    minimum === 1 ? maxScore > 0 && score === maxScore : pointShare >= minimum
  ));

  return { ...level, pointShare };
}
