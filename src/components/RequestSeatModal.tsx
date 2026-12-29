import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, X } from 'lucide-react';
import type { Ride } from '../types/commute';
import { formatDepartureDateTime, formatFare } from '../utils/formatters';

interface RequestSeatModalProps {
  ride: Ride;
  onClose: () => void;
  onSubmit: (seatsRequested: number, note: string) => Promise<void>;
}

export function RequestSeatModal({
  ride,
  onClose,
  onSubmit,
}: RequestSeatModalProps) {
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [note, setNote] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const estimatedTotal = ride.estimatedFare * seatsRequested;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (seatsRequested < 1 || seatsRequested > ride.availableSeats) {
      setSubmitError(`Select between 1 and ${ride.availableSeats} seats.`);
      return;
    }

    setSubmitError(null);
    setSubmitting(true);

    try {
      await onSubmit(seatsRequested, note.trim());
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to send request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-seat-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="request-seat-modal-title"
              className="text-xl font-bold tracking-[-0.02em] text-navy-900"
            >
              Request a seat
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[13.5px] font-medium text-slate-700">
              <span>{ride.pickup}</span>
              <ArrowRight className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              <span>{ride.destination}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatDepartureDateTime(ride.departureTime)} · Driver:{' '}
              {ride.driverName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] text-red-900"
            >
              {submitError}
            </div>
          )}

          <div>
            <label
              htmlFor="request-seats"
              className="block text-sm font-medium text-navy-900"
            >
              Seats needed ({ride.availableSeats} available)
            </label>
            <select
              id="request-seats"
              value={seatsRequested}
              onChange={(event) => setSeatsRequested(Number(event.target.value))}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-[14.5px] text-navy-900 tabular-nums focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            >
              {Array.from({ length: ride.availableSeats }, (_, index) => index + 1).map(
                (count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'seat' : 'seats'}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="request-note"
              className="block text-sm font-medium text-navy-900"
            >
              Message to driver (optional)
            </label>
            <textarea
              id="request-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="I'll be waiting at the library crosswalk with a blue backpack."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[14.5px] text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-600">Estimated share</span>
            <span className="font-mono font-bold text-navy-900 tabular-nums">
              {formatFare(estimatedTotal)}
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer disabled:opacity-65 whitespace-nowrap"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Send request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
