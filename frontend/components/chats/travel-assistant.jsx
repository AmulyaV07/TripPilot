// Starts a grounded travel conversation outside the itinerary workflow.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Textarea } from "../ui/textarea.jsx";
import { AssistantResults } from "./assistant-results.jsx";
import { researchTopics } from "../../lib/research-topics.js";

export function TravelAssistant({ client }) {
  const [params] = useSearchParams();
  const topic = researchTopics.find(({ kind }) => kind === params.get("agent"));
  const [context, setContext] = useState({
    ...(topic ? { kind: topic.kind } : {}),
  });
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const transcript = useRef(null);
  useEffect(() => {
    const list = transcript.current;
    if (turns.length && list?.lastElementChild)
      list.scrollTop = list.lastElementChild.offsetTop;
  }, [turns.length]);
  const ask = async (value) => {
    const message = value.trim();
    if (!message || pending) return;
    setPending(message);
    setError("");
    try {
      const reply = await client.askAssistant({ message, context });
      setContext(reply.context);
      setTurns((list) => [...list, { message, reply }]);
      setDraft("");
    } catch {
      setError(
        "The assistant couldn’t respond. Your question is ready to retry.",
      );
      setDraft(message);
    } finally {
      setPending("");
    }
  };
  const choices = turns.at(-1)?.reply.context.choices;
  const ready = typeof client.askAssistant === "function";

  return (
    <main className="chat-detail-page travel-assistant">
      <header className="chat-detail-header">
        <Link aria-label="Back to chats" to="/app/chats">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1>Travel assistant</h1>
        </div>
        <Link className="ui-button ui-button-outline" to="/app/plan">
          Plan a trip
        </Link>
      </header>
      {!ready ? (
        <p>
          Open TripPilot with its local backend to use destination research in
          chat.
        </p>
      ) : (
        <>
          {turns.length === 0 ? (
            <>
              <p>
                {topic
                  ? `${topic.prompt}. Which city should I look up?`
                  : "Ask about places to visit, restaurants, weather or stays in a city."}
              </p>
              {!topic ? (
                <div className="agents-actions" aria-label="Research topics">
                  {researchTopics.map(({ kind, prompt }) => (
                    <Button
                      key={kind}
                      variant="outline"
                      disabled={Boolean(pending)}
                      onClick={() => void ask(prompt)}
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
          <section
            className="chat-detail-messages"
            aria-label="Assistant conversation"
            ref={transcript}
          >
            {turns.map(({ message, reply }, index) => (
              <div className="assistant-turn" key={index}>
                <article
                  className="chat-message is-user"
                  aria-label="Your question"
                >
                  {message}
                </article>
                <article
                  className="chat-message is-assistant"
                  aria-label="Assistant reply"
                >
                  <p>{reply.message}</p>
                  {reply.result ? (
                    <AssistantResults result={reply.result} client={client} />
                  ) : null}
                  {reply.planCity ? (
                    <Link
                      className="ui-button ui-button-outline"
                      to={`/app/plan?${new URLSearchParams({ destination: reply.planCity })}`}
                    >
                      Open planner
                    </Link>
                  ) : null}
                </article>
              </div>
            ))}
            {pending ? <p role="status">Researching “{pending}”…</p> : null}
          </section>
          {choices?.length ? (
            <div className="agents-actions" aria-label="Location choices">
              {choices.map((choice) => (
                <Button
                  key={choice}
                  variant="outline"
                  disabled={Boolean(pending)}
                  onClick={() => void ask(choice)}
                >
                  {choice}
                </Button>
              ))}
            </div>
          ) : null}
          {error ? <p role="alert">{error}</p> : null}
          <form
            className="chat-detail-composer"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(draft);
            }}
          >
            <Textarea
              aria-label="Ask a travel question"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={600}
              rows={2}
              showCharacterCount={false}
              disabled={Boolean(pending)}
            />
            <Button type="submit" disabled={!draft.trim() || Boolean(pending)}>
              Send
            </Button>
          </form>
        </>
      )}
    </main>
  );
}
