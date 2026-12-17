import nineties from "../assets/icons/90s.svg";
import bornholm from "../assets/icons/bornholm.svg";
import denmark from "../assets/icons/denmark.svg";
import filmTv from "../assets/icons/film-tv.svg";
import gaming from "../assets/icons/gaming.svg";
import geography from "../assets/icons/geography.svg";
import history from "../assets/icons/history.svg";
import nature from "../assets/icons/nature.svg";
import politics from "../assets/icons/politics.svg";
import programming from "../assets/icons/programming.svg";
import language from "../assets/icons/language.svg";
import technology from "../assets/icons/technology.svg";
import entertainment from "../assets/icons/entertainment.svg";
import science from "../assets/icons/science.svg";
import warcraft from "../assets/icons/warcraft.svg";
import defaultIcon from "../assets/icons/default.svg";

const categoryIcons = new Map([
  ["90'erne", nineties],
  ["Bornholm", bornholm],
  ["Danmark", denmark],
  ["Film og tv", filmTv],
  ["Gaming", gaming],
  ["Geografi", geography],
  ["Historie", history],
  ["Natur", nature],
  ["Politik", politics],
  ["Programmering", programming],
  ["Sprog", language],
  ["Teknologi", technology],
  ["Underholdning", entertainment],
  ["Videnskab", science],
  ["Warcraft", warcraft],
]);

export function getCategoryIcon(name) {
  return categoryIcons.get(name) ?? defaultIcon;
}
