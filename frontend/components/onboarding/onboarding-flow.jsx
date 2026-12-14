// Guides travelers through a validated, resumable assistant setup flow.
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Compass, MapPin, X } from "lucide-react";
import {
  onboardingBasicsSchema,
  onboardingProfileSchema,
  onboardingTravelStyleSchema,
  onboardingTripIntentSchema,
} from "@trippilot/shared/schemas";
import { useOnboardingStore } from "../../lib/onboarding/store.js";
import { Button, Input, Modal } from "../ui";
import { BrandMark } from "../ui/brand-mark.jsx";

const stepLabels = [
  "The basics",
  "A trip in mind",
  "Your travel style",
  "All set",
];
const paces = [
  { value: "slow", label: "Slow & spacious", detail: "Fewer stops, more time" },
  {
    value: "balanced",
    label: "A little of everything",
    detail: "A comfortable mix",
  },
  { value: "full", label: "Make the most of it", detail: "Lots to see and do" },
];
const interests = [
  "Beaches",
  "Culture",
  "Food",
  "Nature",
  "History",
  "Nightlife",
  "Wellness",
  "Adventure",
];
const foods = [
  "Vegetarian",
  "Vegan",
  "Pescatarian",
  "Halal",
  "Kosher",
  "Gluten-free",
  "No preference",
];
const budgets = [
  { value: "budget", label: "Keep it easy" },
  { value: "balanced", label: "Comfortable" },
  { value: "premium", label: "A little extra" },
  { value: "luxury", label: "Go all out" },
];
const schemas = [
  onboardingBasicsSchema,
  onboardingTripIntentSchema,
  onboardingTravelStyleSchema,
];

const emptyForm = {
  basics: {
    firstName: "",
    lastName: "",
    homeCity: "",
    homeAddress: "",
    workAddress: "",
  },
  tripIntent: { tripInMind: "" },
  travelStyle: { pace: "", interests: [], food: [], budgetLevel: "" },
};

function ChoiceCard({ selected, title, description, onClick }) {
  return (
    <button
      aria-pressed={selected}
      className={`onboarding-choice-card ${selected ? "is-selected" : ""}`}
      onClick={onClick}
      type="button"
    >
      <span className="onboarding-choice-check">
        {selected ? <Check aria-hidden="true" /> : null}
      </span>
      <strong>{title}</strong>
      {description ? <small>{description}</small> : null}
    </button>
  );
}

function ChipChoices({ label, options, selected, onToggle }) {
  return (
    <fieldset className="onboarding-chip-group">
      <legend>{label}</legend>
      <div>
        {options.map((option) => {
          const value =
            option === "No preference"
              ? "no-preference"
              : option.toLocaleLowerCase().replaceAll(" ", "-");
          const isSelected = selected.includes(value);
          return (
            <button
              aria-pressed={isSelected}
              className={`onboarding-chip ${isSelected ? "is-selected" : ""}`}
              key={option}
              onClick={() => onToggle(value)}
              type="button"
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function FinishSummary({ profile }) {
  const { basics, tripIntent, travelStyle } = profile;
  const preferences = [
    paces.find((pace) => pace.value === travelStyle.pace)?.label,
    ...travelStyle.interests.map(
      (interest) => interest[0].toUpperCase() + interest.slice(1),
    ),
    ...travelStyle.food.map((food) =>
      food === "no-preference"
        ? "No food preference"
        : food[0].toUpperCase() + food.slice(1),
    ),
    budgets.find((budget) => budget.value === travelStyle.budgetLevel)?.label,
  ].filter(Boolean);
  return (
    <div className="onboarding-finish-summary">
      <div className="onboarding-finish-icon">
        <Check aria-hidden="true" />
      </div>
      <h2>Review your preferences</h2>
      <p>Check your details before saving.</p>
      <dl>
        <div>
          <dt>Home base</dt>
          <dd>{basics.homeCity}</dd>
        </div>
        <div>
          <dt>Trip in mind</dt>
          <dd>
            {tripIntent.tripInMind === "yes"
              ? "Yes, let's plan it"
              : "Not just yet"}
          </dd>
        </div>
        <div>
          <dt>Your style</dt>
          <dd>{preferences.join(" · ")}</dd>
        </div>
      </dl>
    </div>
  );
}

export function OnboardingFlow() {
  const navigate = useNavigate();
  const savedProfile = useOnboardingStore((state) => state.profile);
  const saveProfile = useOnboardingStore((state) => state.saveProfile);
  const markSkipped = useOnboardingStore((state) => state.markSkipped);
  const [form, setForm] = useState(() => savedProfile ?? emptyForm);
  const [step, setStep] = useState(0);
  const [skipOpen, setSkipOpen] = useState(false);

  const stepValues = [form.basics, form.tripIntent, form.travelStyle];
  const validation =
    step < 3
      ? schemas[step].safeParse(stepValues[step])
      : { success: true, error: undefined };
  const progress = ((step + 1) / stepLabels.length) * 100;
  const stepError = validation.error?.issues[0]?.message ?? "";

  function updateBasics(field, value) {
    setForm((current) => ({
      ...current,
      basics: { ...current.basics, [field]: value },
    }));
  }

  function updateTravelStyle(field, value) {
    setForm((current) => ({
      ...current,
      travelStyle: { ...current.travelStyle, [field]: value },
    }));
  }

  function toggleChoice(field, value) {
    const selected = form.travelStyle[field];
    updateTravelStyle(
      field,
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  }

  function next() {
    if (!validation.success) return;
    if (step < 3) {
      setStep((current) => current + 1);
      return;
    }
    const profile = onboardingProfileSchema.parse(form);
    saveProfile(profile);
    navigate("/app");
  }

  function back() {
    setStep((current) => Math.max(0, current - 1));
  }

  function skip() {
    markSkipped();
    setSkipOpen(false);
    navigate("/app");
  }

  const helperText = useMemo(() => {
    if (step === 0) return "Enter your first name and home city.";
    if (step === 1) return "Add a destination now or leave it for later.";
    if (step === 2)
      return "Set your pace, interests, food preferences, and budget.";
    return "You can update these details in Settings.";
  }, [step]);

  return (
    <main className="onboarding-screen">
      <section aria-label="Assistant setup" className="onboarding-form-side">
        <header className="onboarding-topbar">
          <a
            aria-label="TripPilot home"
            className="onboarding-brand"
            href="/app"
          >
            <BrandMark />
            TripPilot
          </a>
          <Button onClick={() => setSkipOpen(true)} variant="ghost">
            Skip <X aria-hidden="true" />
          </Button>
        </header>

        <div className="onboarding-form-content">
          <div className="onboarding-step-heading">
            <p className="onboarding-step-kicker">
              Assistant setup · Step {Math.min(step + 1, 4)} of 4
            </p>
            <h1>
              {step === 0
                ? "Your profile"
                : step === 1
                  ? "Your next destination"
                  : step === 2
                    ? "Travel preferences"
                    : "Review your profile"}
            </h1>
            <p>{helperText}</p>
          </div>

          {step === 0 ? (
            <div className="onboarding-field-grid">
              <label>
                First name
                <Input
                  autoComplete="given-name"
                  onChange={(event) =>
                    updateBasics("firstName", event.currentTarget.value)
                  }
                  placeholder="e.g. Aditi"
                  value={form.basics.firstName}
                />
              </label>
              <label>
                Last name
                <Input
                  autoComplete="family-name"
                  onChange={(event) =>
                    updateBasics("lastName", event.currentTarget.value)
                  }
                  placeholder="e.g. Rao"
                  value={form.basics.lastName}
                />
              </label>
              <label className="onboarding-field-wide">
                Home city
                <Input
                  autoComplete="address-level2"
                  onChange={(event) =>
                    updateBasics("homeCity", event.currentTarget.value)
                  }
                  placeholder="e.g. Bengaluru"
                  value={form.basics.homeCity}
                />
              </label>
              <label className="onboarding-field-wide">
                Home address <span>(optional)</span>
                <Input
                  autoComplete="street-address"
                  onChange={(event) =>
                    updateBasics("homeAddress", event.currentTarget.value)
                  }
                  placeholder="Area or neighborhood"
                  value={form.basics.homeAddress}
                />
              </label>
              <label className="onboarding-field-wide">
                Work address <span>(optional)</span>
                <Input
                  onChange={(event) =>
                    updateBasics("workAddress", event.currentTarget.value)
                  }
                  placeholder="Area or neighborhood"
                  value={form.basics.workAddress}
                />
              </label>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="onboarding-choice-grid onboarding-trip-choice">
              <ChoiceCard
                selected={form.tripIntent.tripInMind === "yes"}
                title="Yes, I have somewhere in mind"
                description="Let's make a plan for it."
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    tripIntent: { tripInMind: "yes" },
                  }))
                }
              />
              <ChoiceCard
                selected={form.tripIntent.tripInMind === "no"}
                title="Not just yet"
                description="I'm happy to explore first."
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    tripIntent: { tripInMind: "no" },
                  }))
                }
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="onboarding-style-form">
              <fieldset className="onboarding-chip-group">
                <legend>Your pace</legend>
                <div className="onboarding-pace-grid">
                  {paces.map((pace) => (
                    <ChoiceCard
                      key={pace.value}
                      selected={form.travelStyle.pace === pace.value}
                      title={pace.label}
                      description={pace.detail}
                      onClick={() => updateTravelStyle("pace", pace.value)}
                    />
                  ))}
                </div>
              </fieldset>
              <ChipChoices
                label="Things you love"
                options={interests}
                selected={form.travelStyle.interests}
                onToggle={(value) => toggleChoice("interests", value)}
              />
              <ChipChoices
                label="Food preferences"
                options={foods}
                selected={form.travelStyle.food}
                onToggle={(value) => toggleChoice("food", value)}
              />
              <fieldset className="onboarding-chip-group">
                <legend>Budget feel</legend>
                <div className="onboarding-budget-grid">
                  {budgets.map((budget) => (
                    <button
                      aria-pressed={
                        form.travelStyle.budgetLevel === budget.value
                      }
                      className={`onboarding-budget-choice ${form.travelStyle.budgetLevel === budget.value ? "is-selected" : ""}`}
                      key={budget.value}
                      onClick={() =>
                        updateTravelStyle("budgetLevel", budget.value)
                      }
                      type="button"
                    >
                      {budget.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          ) : null}

          {step === 3 ? <FinishSummary profile={form} /> : null}
          {stepError ? (
            <p className="onboarding-validation-message" role="alert">
              {stepError}
            </p>
          ) : null}
        </div>

        <footer className="onboarding-footer">
          <div className="onboarding-progress-wrap">
            <div className="onboarding-progress-label">
              <span>{stepLabels[step]}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div
              aria-label={`Setup progress ${Math.round(progress)} percent`}
              className="onboarding-progress-track"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="onboarding-footer-actions">
            <Button disabled={step === 0} onClick={back} variant="outline">
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
            <Button disabled={!validation.success} onClick={next}>
              {step === 3 ? "Finish setup" : "Next"}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </footer>
      </section>

      <aside aria-label="Travel inspiration" className="onboarding-image-side">
        <img
          alt="A colorful coastal view to inspire your next trip"
          src="/onboarding/travel-inspiration.webp"
        />
        <div className="onboarding-image-shade" />
        <div className="onboarding-image-caption">
          <span>
            <Compass aria-hidden="true" /> Assistant setup
          </span>
          <h2>Your planning profile</h2>
          <p>Save the preferences you want to keep for future trips.</p>
        </div>
        <div className="onboarding-image-location">
          <MapPin aria-hidden="true" /> Goa, India
        </div>
      </aside>

      <Modal
        description="You can finish setup later."
        onOpenChange={setSkipOpen}
        open={skipOpen}
        themeClassName="theme-dark"
        title="Skip setup for now?"
      >
        <div className="onboarding-skip-actions">
          <Button onClick={skip}>Skip for now</Button>
          <Button onClick={() => setSkipOpen(false)} variant="outline">
            Keep going
          </Button>
        </div>
      </Modal>
    </main>
  );
}
