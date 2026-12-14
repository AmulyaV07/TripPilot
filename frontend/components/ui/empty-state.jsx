// Implements the empty state interface component.
export function EmptyState({ title, description, icon, action }) {
  return (
    <section
      className="ui-panel grid justify-items-center text-center p-8"
      style={{ gap: "var(--space-3)" }}
      aria-labelledby="empty-state-title"
    >
      {icon ? (
        <div className="text-muted" aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <h3 className="display-font text-heading-4" id="empty-state-title">
        {title}
      </h3>
      <p className="max-w-sm text-body-3 text-muted-foreground">
        {description}
      </p>
      {action}
    </section>
  );
}
