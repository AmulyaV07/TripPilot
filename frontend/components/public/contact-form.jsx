"use client";
// Implements the contact form interface component.
import { useState } from "react";
import { Check, Send } from "lucide-react";
import { contactSubmissionSchema } from "@trippilot/shared/schemas";
import { apiClient } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
const initialValues = {
  name: "",
  email: "",
  topic: "general",
  message: "",
};
export function ContactForm() {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    const result = contactSubmissionSchema.safeParse({
      ...values,
      createdAt: new Date().toISOString(),
    });
    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
          "Check the form fields and try again.",
      );
      return;
    }
    try {
      await apiClient.submitContact(result.data);
      setError("");
      setSuccess(true);
    } catch {
      setError("We couldn't save your message. Please try again.");
    }
  };
  if (success)
    return (
      <div className="public-form-success" role="status">
        <span>
          <Check aria-hidden="true" />
        </span>
        <h2>Saved on this device</h2>
        <p>This demo saved your message in this browser. It wasn’t sent.</p>
      </div>
    );
  return (
    <form className="public-form contact-form" noValidate onSubmit={submit}>
      <div className="contact-field">
        <label htmlFor="contact-name">Name</label>
        <Input
          autoComplete="name"
          id="contact-name"
          maxLength={100}
          onChange={(e) =>
            setValues({ ...values, name: e.currentTarget.value })
          }
          value={values.name}
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-email">Email</label>
        <Input
          autoComplete="email"
          id="contact-email"
          onChange={(e) =>
            setValues({ ...values, email: e.currentTarget.value })
          }
          type="email"
          value={values.email}
        />
      </div>
      <div className="contact-field contact-field-wide">
        <label htmlFor="contact-topic">Topic</label>
        <select
          className="ui-input"
          id="contact-topic"
          onChange={(e) =>
            setValues({
              ...values,
              topic: e.currentTarget.value,
            })
          }
          value={values.topic}
        >
          <option value="general">General question</option>
          <option value="support">Product support</option>
          <option value="partnership">Partnership</option>
          <option value="press">Press</option>
        </select>
      </div>
      <div className="contact-field contact-field-wide">
        <label htmlFor="contact-message">Message</label>
        <Textarea
          id="contact-message"
          maxLength={2000}
          minLength={10}
          onChange={(e) =>
            setValues({ ...values, message: e.currentTarget.value })
          }
          placeholder="How can we help?"
          showCharacterCount
          value={values.message}
        />
      </div>
      {error ? (
        <p className="public-error contact-field-wide" role="alert">
          {error}
        </p>
      ) : null}
      <div className="contact-field-wide">
        <Button type="submit">
          Save sample message <Send aria-hidden="true" size={16} />
        </Button>
        <p className="form-demo-note">
          Demo mode: the message is saved in local browser storage.
        </p>
      </div>
    </form>
  );
}
