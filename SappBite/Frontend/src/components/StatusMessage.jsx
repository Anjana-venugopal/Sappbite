const stateLabels = {
  loading: "Loading",
  error: "Error",
  success: "Success",
  info: "Information"
};

function StatusMessage({ type = "info", message = "" }) {
  const state = Object.hasOwn(stateLabels, type) ? type : "info";

  return (
    <div
      className={`status-message status-message--${state}`}
      role={state === "error" ? "alert" : "status"}
      aria-live={state === "error" ? "assertive" : "polite"}
    >
      {state === "loading" && (
        <span className="status-message__spinner" aria-hidden="true" />
      )}
      <span className="status-message__label">{stateLabels[state]}</span>
      <span>{message}</span>
    </div>
  );
}

export default StatusMessage;
