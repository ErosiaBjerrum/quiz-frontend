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
import { API_URL } from "../backendConfig";

const categoryIcons = [
  { iconKey: "90s", name: "90'erne", src: nineties },
  { iconKey: "bornholm", name: "Bornholm", src: bornholm },
  { iconKey: "denmark", name: "Danmark", src: denmark },
  { iconKey: "film-tv", name: "Film og tv", src: filmTv },
  { iconKey: "gaming", name: "Gaming", src: gaming },
  { iconKey: "geography", name: "Geografi", src: geography },
  { iconKey: "history", name: "Historie", src: history },
  { iconKey: "nature", name: "Natur", src: nature },
  { iconKey: "politics", name: "Politik", src: politics },
  { iconKey: "programming", name: "Programmering", src: programming },
  { iconKey: "language", name: "Sprog", src: language },
  { iconKey: "technology", name: "Teknologi", src: technology },
  { iconKey: "entertainment", name: "Underholdning", src: entertainment },
  { iconKey: "science", name: "Videnskab", src: science },
  { iconKey: "warcraft", name: "Warcraft", src: warcraft },
  { iconKey: "default", name: "Standard", src: defaultIcon },
];

export const builtInCategoryIcons = categoryIcons.map(({ iconKey, name }) => ({ iconKey, name }));

export function getCategoryIcon(name, iconKey) {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(iconKey)) {
    return `${API_URL}/categories/icons/${iconKey}`;
  }
  return categoryIcons.find(icon => icon.iconKey === iconKey)?.src
    ?? categoryIcons.find(icon => icon.name === name)?.src ?? defaultIcon;
}
