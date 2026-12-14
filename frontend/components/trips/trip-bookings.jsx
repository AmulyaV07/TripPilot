// Lists saved booking records for a single trip.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  CircleDollarSign,
  Ticket,
  Plus,
  Trash2,
  Pencil,
  Upload,
} from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { validateReceiptFile } from "../../lib/sharing.js";
import { Button } from "../ui/button.jsx";
import { Modal } from "../ui/modal.jsx";
import { Drawer } from "../ui/drawer.jsx";
import { Input } from "../ui/input.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

const statusLabel = {
  idea: "Idea",
  planned: "Planned",
  booked: "Booked",
  cancelled: "Cancelled",
};
const statusOptions = ["idea", "planned", "booked", "cancelled"];
const prettyDate = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const money = (value, unit) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: unit,
    maximumFractionDigits: 0,
  }).format(value);

export default function TripBookingsPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const queryClient = useQueryClient();
  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
    enabled: Boolean(tripId),
  });
  const bookingsQuery = useQuery({
    queryKey: ["bookings", tripId],
    queryFn: () => client.listBookings(tripId),
    enabled: Boolean(tripId),
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [drawerBooking, setDrawerBooking] = useState(null);
  const [extracted, setExtracted] = useState(null);
  const [receiptError, setReceiptError] = useState("");
  const [status, setStatus] = useState("planned");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("stay");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [readingReceipt, setReadingReceipt] = useState(false);
  const refreshBookings = () =>
    queryClient.invalidateQueries({ queryKey: ["bookings"] });
  const saveRecord = useMutation({
    mutationFn: ({ record, update }) =>
      update ? client.updateBooking(record) : client.addBooking(record),
    onSuccess: refreshBookings,
  });
  const removeRecord = useMutation({
    mutationFn: (id) => client.deleteBooking(id),
    onSuccess: refreshBookings,
  });

  const resetForm = () => {
    setEditing(null);
    setTitle("");
    setType("stay");
    setDate("");
    setAmount("");
    setCurrency("INR");
    setConfirmationCode("");
    setStatus("planned");
  };
  const openNew = () => {
    saveRecord.reset();
    resetForm();
    setFormOpen(true);
  };
  const openEdit = (booking) => {
    saveRecord.reset();
    setEditing(booking);
    setTitle(booking.title);
    setType(booking.type);
    setDate(booking.date);
    setAmount(String(booking.cost));
    setCurrency(booking.currency);
    setConfirmationCode(booking.confirmationCode ?? "");
    setStatus(booking.status);
    setFormOpen(true);
    setDrawerBooking(null);
  };

  const saveBooking = (event) => {
    event.preventDefault();
    if (saveRecord.isPending) return;
    const payload = {
      ...editing,
      id:
        editing?.id ??
        `booking-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
      tripId,
      type,
      title: title.trim() || "Booking",
      date: date || new Date().toISOString().slice(0, 10),
      cost: Number(amount) || 0,
      currency,
      status,
      confirmationCode: confirmationCode || undefined,
    };
    saveRecord.mutate(
      { record: payload, update: Boolean(editing) },
      {
        onSuccess: () => {
          setFormOpen(false);
          resetForm();
        },
      },
    );
  };

  const onReceiptChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setReceiptError("");
    setExtracted(null);
    if (!file) return;
    const check = validateReceiptFile(file);
    if (!check.ok) {
      setReceiptError(check.error);
      return;
    }
    setReadingReceipt(true);
    try {
      setExtracted(await client.extractReceipt(file));
    } catch (readError) {
      setReceiptError(
        readError instanceof Error
          ? readError.message
          : "We could not read that receipt.",
      );
    } finally {
      setReadingReceipt(false);
    }
  };

  const confirmReceipt = () => {
    if (!extracted?.complete || extracted.sample || saveRecord.isPending)
      return;
    saveRecord.mutate(
      {
        record: {
          id: `booking-receipt-${Date.now()}`,
          tripId,
          type: "stay",
          title: extracted.provider || "Receipt booking",
          date: extracted.date,
          cost: extracted.amount || 0,
          currency: extracted.currency || "INR",
          status: "booked",
          source: "receipt",
          confirmationCode: extracted.confirmationCode || undefined,
        },
      },
      {
        onSuccess: () => setExtracted(null),
        onError: () =>
          setReceiptError("Could not save the receipt. Try again."),
      },
    );
  };

  if (tripQuery.isPending || bookingsQuery.isPending)
    return (
      <main className="trip-bookings-page">
        <Skeleton className="h-10 w-56" />
        <div className="trip-bookings-skeletons">
          {[1, 2].map((item) => (
            <Skeleton key={item} className="trip-booking-skeleton" />
          ))}
        </div>
      </main>
    );
  if (tripQuery.isError || bookingsQuery.isError)
    return (
      <main className="trip-bookings-page">
        <section className="trip-bookings-state">
          <h1>Bookings unavailable</h1>
          <p>We couldn’t load the records for this trip.</p>
          <Button
            onClick={() => {
              void tripQuery.refetch();
              void bookingsQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  if (!tripQuery.data)
    return (
      <main className="trip-bookings-page">
        <section className="trip-bookings-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );
  const bookings = (bookingsQuery.data ?? []).sort((first, second) =>
    first.date.localeCompare(second.date),
  );

  return (
    <main className="trip-bookings-page">
      <header className="trip-bookings-header">
        <div>
          <Link to={`/app/trips/${tripId}`}>
            <ArrowLeft size={15} /> {tripQuery.data.title}
          </Link>
          <span className="trip-eyebrow">TRIP RECORDS</span>
          <h1>Bookings</h1>
          <p>Record confirmations, costs, and planned reservations.</p>
        </div>
        <div className="trip-bookings-actions">
          <Button variant="outline" onClick={openNew}>
            <Plus size={15} /> Add booking
          </Button>
        </div>
      </header>

      <section className="trip-receipt-upload">
        <label className="trip-receipt-label">
          <Upload size={15} />{" "}
          {readingReceipt ? "Reading receipt…" : "Upload receipt"}
          <input
            type="file"
            accept="image/*,application/pdf"
            disabled={readingReceipt || saveRecord.isPending}
            aria-label="Upload receipt"
            onChange={(e) => void onReceiptChange(e)}
            className="sr-only"
          />
        </label>
        {receiptError && <p role="alert">{receiptError}</p>}
        {extracted && (
          <div className="trip-receipt-confirm">
            <p>
              {extracted.sample
                ? "Sample receipt details: "
                : "Receipt details: "}
              {extracted.provider ?? "provider missing"} ·{" "}
              {extracted.date ?? "date missing"} · {extracted.amount ?? 0}{" "}
              {extracted.currency ?? ""}.
            </p>
            {extracted.sample ? (
              <p>To enter details from your own receipt, use Add booking.</p>
            ) : (
              <Button
                disabled={!extracted.complete || saveRecord.isPending}
                onClick={() => void confirmReceipt()}
              >
                Confirm and save
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                setExtracted(null);
              }}
            >
              Cancel
            </Button>
          </div>
        )}
      </section>

      {bookings.length ? (
        <section className="trip-bookings-list" aria-label="Trip bookings">
          {bookings.map((booking) => (
            <article className="trip-booking-record" key={booking.id}>
              <span className="trip-booking-record-icon">
                {booking.type === "transport" ? (
                  <CalendarDays size={19} />
                ) : booking.type === "stay" ? (
                  <Ticket size={19} />
                ) : (
                  <CircleDollarSign size={19} />
                )}
              </span>
              <div className="trip-booking-record-main">
                <span className="trip-booking-kind">{booking.type}</span>
                <h2>{booking.title}</h2>
                <p>
                  <CalendarDays size={13} /> {prettyDate(booking.date)}
                </p>
                {booking.confirmationCode && (
                  <small>Confirmation · {booking.confirmationCode}</small>
                )}
              </div>
              <div className="trip-booking-record-side">
                <span className={`trip-booking-status is-${booking.status}`}>
                  {statusLabel[booking.status] ?? booking.status}
                </span>
                <strong>{money(booking.cost, booking.currency)}</strong>
                <Button
                  variant="ghost"
                  onClick={() => {
                    removeRecord.reset();
                    setDrawerBooking(booking);
                  }}
                >
                  Details
                </Button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="trip-bookings-state">
          <Ticket size={25} />
          <h2>No bookings for this trip yet</h2>
          <p>
            When you add a booking record, its dates and confirmation details
            will appear here.
          </p>
          <Link
            className="ui-button ui-button-outline"
            to={`/app/trips/${tripId}/itinerary`}
          >
            Review itinerary
          </Link>
        </section>
      )}

      <Modal
        title={editing ? "Edit booking" : "Add booking"}
        description="Record a provider confirmation."
        open={formOpen}
        onOpenChange={setFormOpen}
      >
        <form className="trip-booking-form" onSubmit={saveBooking}>
          <label>
            Provider / title
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="transport">Transport</option>
              <option value="stay">Stay</option>
              <option value="activity">Activity</option>
            </select>
          </label>
          <label>
            Date
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            Amount
            <Input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label>
            Currency
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </label>
          <label>
            Confirmation code
            <Input
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value)}
            />
          </label>
          <div className="trip-booking-status-chips">
            {statusOptions.map((option) => (
              <button
                key={option}
                type="button"
                className={`trip-booking-status-chip ${
                  status === option ? "is-selected" : ""
                }`}
                onClick={() => setStatus(option)}
              >
                {statusLabel[option]}
              </button>
            ))}
          </div>
          {saveRecord.isError ? (
            <p role="alert">Could not save the booking. Try again.</p>
          ) : null}
          <Button type="submit" disabled={saveRecord.isPending}>
            {saveRecord.isPending ? "Saving…" : "Save booking"}
          </Button>
        </form>
      </Modal>

      {drawerBooking && (
        <Drawer
          title={drawerBooking.title}
          open
          onOpenChange={(open) => {
            if (!open) setDrawerBooking(null);
          }}
        >
          <p>{drawerBooking.type}</p>
          <p>{prettyDate(drawerBooking.date)}</p>
          <p>
            {statusLabel[drawerBooking.status]} ·{" "}
            {money(drawerBooking.cost, drawerBooking.currency)}
          </p>
          {drawerBooking.confirmationCode && (
            <p>Confirmation · {drawerBooking.confirmationCode}</p>
          )}
          <div className="trip-booking-drawer-actions">
            <Button variant="outline" onClick={() => openEdit(drawerBooking)}>
              <Pencil size={15} /> Edit
            </Button>
            <Button
              variant="ghost"
              disabled={removeRecord.isPending}
              onClick={() =>
                removeRecord.mutate(drawerBooking.id, {
                  onSuccess: () => setDrawerBooking(null),
                })
              }
            >
              <Trash2 size={15} /> Delete
            </Button>
            <Button variant="ghost" onClick={() => setDrawerBooking(null)}>
              Close
            </Button>
          </div>
          {removeRecord.isError ? (
            <p role="alert">Could not delete the booking. Try again.</p>
          ) : null}
        </Drawer>
      )}
    </main>
  );
}
