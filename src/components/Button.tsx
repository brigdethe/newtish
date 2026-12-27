import { useState, type MouseEventHandler, type ReactNode } from "react";
import { Link } from "react-router-dom";
import "./Button.css";

interface Props {
  children: ReactNode;
  /** Internal path. When given, the button is a link. */
  to?: string;
  type?: "submit" | "button";
  variant?: "primary" | "secondary" | "light" | "book";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  className?: string;
}

export function Button({ children, to, type = "button", variant = "primary", disabled, onClick, className }: Props) {
  // As in the original, the first hover changes colour at once and only later ones animate.
  const [hovered, setHovered] = useState(false);
  const onPointerEnter = hovered ? undefined : () => requestAnimationFrame(() => requestAnimationFrame(() => setHovered(true)));
  const classes = ["button", `button-${variant}`, hovered && "button-animated", "t-button", className].filter(Boolean).join(" ");
  if (to !== undefined) return <Link to={to} className={classes} onClick={onClick} onPointerEnter={onPointerEnter}>{children}</Link>;
  return <button type={type} className={classes} disabled={disabled} onClick={onClick} onPointerEnter={onPointerEnter}>{children}</button>;
}
