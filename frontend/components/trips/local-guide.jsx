// Renders curated dishes, areas, experiences and festivals with their limits stated.
const Group = ({ title, rows }) =>
  rows.length ? (
    <>
      <h3>{title}</h3>
      <ul className="trip-events-list">
        {rows.map(([name, detail]) => (
          <li key={name}>
            <div>
              <strong>{name}</strong>
              {detail ? <span>{detail}</span> : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  ) : null;

export function LocalGuide({ guide, sections = ["food", "stay", "events"] }) {
  return (
    <>
      <p className="trip-events-note">{guide.label}</p>
      {sections.includes("food") ? (
        <>
          <Group
            title="Dishes to try"
            rows={guide.dishes.map((d) => [
              d.name,
              `${d.note} · about ${d.cost} per person`,
            ])}
          />
          <Group
            title="Good areas to eat"
            rows={guide.diningAreas.map((area) => [area])}
          />
        </>
      ) : null}
      {sections.includes("stay") ? (
        <Group
          title="Where to stay"
          rows={guide.stayAreas.map((area) => [area.name, area.why])}
        />
      ) : null}
      {sections.includes("events") ? (
        <>
          <Group
            title="Cultural experiences (not date-verified)"
            rows={guide.experiences.map((e) => [e.name, e.when])}
          />
          <Group
            title="Annual festivals (dates vary, check before travel)"
            rows={guide.festivals.map((f) => [f.name, `Usually ${f.month}`])}
          />
        </>
      ) : null}
    </>
  );
}
