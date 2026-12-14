// Reports the outcome of settings actions without hiding failed edits.
export function SettingsFeedback({
  action,
  success,
  failure = "Could not save your changes. Try again.",
}) {
  if (action.isError)
    return (
      <p className="settings-error" role="alert">
        {failure}
      </p>
    );
  if (action.isSuccess) return <p role="status">{success}</p>;
  return null;
}

export function SettingsLoad({ query }) {
  if (query.isError) {
    return (
      <p role="alert">
        Settings are unavailable.{" "}
        <button
          type="button"
          className="library-link"
          onClick={() => void query.refetch()}
        >
          Try again
        </button>
      </p>
    );
  }
  if (query.isPending) return <p role="status">Loading settings…</p>;
  return null;
}
