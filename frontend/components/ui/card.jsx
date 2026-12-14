// Implements the card interface component.
export function Card({ className = "", tone = "default", ...props }) {
  const toneClass = tone === "default" ? "" : `ui-card-${tone}`;
  return <section className={`ui-card ${toneClass} ${className}`} {...props} />;
}
