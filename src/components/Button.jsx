import { Link } from "react-router";
import Icon from "./Icon";
import { theme, buttonStyles as styles } from "../theme";

export default function Button({ children, icon, to, disabled, variant = "primary", size, state,
  className = "", ref, ...props }) {
  const hero = size === "hero";
  const classes = [styles.button, styles[variant], hero ? styles.hero : theme.surface,
    state && styles[state], className].filter(Boolean).join(" ");
  const face = (
    <span className={styles.content}>
      {icon && <Icon name={icon} className={styles.icon} />}
      <span className={styles.label}>{children}</span>
    </span>
  );

  if (to && !disabled) {
    return <Link className={classes} to={to} ref={ref} {...props}>{face}</Link>;
  }
  return <button className={classes} type="button" disabled={disabled} ref={ref} {...props}>{face}</button>;
}
