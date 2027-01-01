import styles from "./Avatar.module.css";
import { avatars } from "./avatarCatalog";

export function AvatarImage({ avatarId }) {
  return Object.hasOwn(avatars, avatarId) ? <img className={styles.image} src={avatars[avatarId]} alt="" /> : null;
}

export function PlayerName({ name, avatarId }) {
  if (!Object.hasOwn(avatars, avatarId)) return name;
  return <span className={styles.playerName}><AvatarImage avatarId={avatarId} /><span>{name}</span></span>;
}
