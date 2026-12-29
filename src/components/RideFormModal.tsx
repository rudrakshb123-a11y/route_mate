import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Ride, RideFormValues } from '../types/commute';
import {
  getDefaultDepartureValue,
  toDateTimeLocalValue,
} from '../utils/formatters';

interface RideFormModalProps {
  ride?: Ride | null;
  onClose: () => void;
  onSubmit: (values: RideFormValues) => Promise<void>;
}

interface FormErrors {
  pickup?: string;
  destination?: string;
  departureTime?: string;
  totalSeats?: string;
  estimatedFare?: string;
}

export function RideFormModal({
  ride,
  onClose,
  onSubmit,
}: RideFormModalProps) {
  const isEditing = Boolean(ride);

  const [pickup, setPickup] = useState(ride?.pickup ?? '');
  const [destination, setDestination] = useState(ride?.destination ?? '');
  const [departureTime, setDepartureTime] = useState(
    ride ? toDateTimeLocalValue(ride.departureTime) : getDefaultDepartureValue(),
  );
  const [totalSeats, setTotalSeats] = useState(String(ride?.totalSeats ?? 3));
  const [estimatedFare, setEstimatedFare] = useState(
    String(ride?.estimatedFare ?? 60),
  );
  const [vehicleInfo, setVehicleInfo] = useState(ride?.vehicleInfo ?? '');
  const [notes, setNotes] = useState(ride?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (pickup.trim().length < 2) {
      next.pickup = 'Enter a pickup point.';
    }
    if (destination.trim().length < 2) {
      next.destination = 'Enter a destination.';
    }
    if (!departureTime || Number.isNaN(new Date(departureTime).getTime())) {
      next.departureTime = 'Choose a valid departure date and time.';
    }
    const seatsNum = Number(totalSeats);
    if (!Number.isInteger(seatsNum) || seatsNum < 1 || seatsNum > 8) {
      next.totalSeats = 'Enter between 1 and 8 seats.';
    }
    const fareNum = Number(estimatedFare);
    if (!Number.isFinite(fareNum) || fareNum < 0) {
      next.estimatedFare = 'Enter a valid fare (0 or higher).';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    try {
      await onSubmit({
        pickup: pickup.trim(),
        destination: destination.trim(),
        departureTime,
        totalSeats: Number(totalSeats),
        estimatedFare: Number(estimatedFare),
        vehicleInfo: vehicleInfo.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to save ride.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    `mt-1.5 w-full min-h-[44px] rounded-lg border bg-white px-3.5 text-[14.5px] text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/20'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ride-form-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="ride-form-modal-title"
              className="text-xl font-bold tracking-[-0.02em] text-navy-900"
            >
              {isEditing ? 'Edit ride' : 'Post a new ride'}
            </h2>
            <p className="mt-1 text-[13.5px] text-slate-600">
              {isEditing
                ? 'Update your route timing, seats, or estimated fare.'
                : 'Share your upcoming commute so fellow students can request a seat.'}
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

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13.5px] text-red-900"
            >
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ride-pickup"
                className="block text-sm font-medium text-navy-900"
              >
                Pickup location
              </label>
              <input
                id="ride-pickup"
                type="text"
                value={pickup}
                onChange={(event) => {
                  setPickup(event.target.value);
                  if (errors.pickup) setErrors((p) => ({ ...p, pickup: undefined }));
                }}
                placeholder="North Hostel Gate"
                className={inputClass(Boolean(errors.pickup))}
              />
              {errors.pickup && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.pickup}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ride-destination"
                className="block text-sm font-medium text-navy-900"
              >
                Destination
              </label>
              <input
                id="ride-destination"
                type="text"
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value);
                  if (errors.destination)
                    setErrors((p) => ({ ...p, destination: undefined }));
                }}
                placeholder="Engineering Block A"
                className={inputClass(Boolean(errors.destination))}
              />
              {errors.destination && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.destination}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="ride-departure"
              className="block text-sm font-medium text-navy-900"
            >
              Departure date &amp; time
            </label>
            <input
              id="ride-departure"
              type="datetime-local"
              value={departureTime}
              onChange={(event) => {
                setDepartureTime(event.target.value);
                if (errors.departureTime)
                  setErrors((p) => ({ ...p, departureTime: undefined }));
              }}
              className={`${inputClass(Boolean(errors.departureTime))} tabular-nums`}
            />
            {errors.departureTime && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.departureTime}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ride-seats"
                className="block text-sm font-medium text-navy-900"
              >
                Total seats offered
              </label>
              <input
                id="ride-seats"
                type="number"
                min={1}
                max={8}
                step={1}
                value={totalSeats}
                onChange={(event) => {
                  setTotalSeats(event.target.value);
                  if (errors.totalSeats)
                    setErrors((p) => ({ ...p, totalSeats: undefined }));
                }}
                className={`${inputClass(Boolean(errors.totalSeats))} tabular-nums`}
              />
              {errors.totalSeats && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.totalSeats}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ride-fare"
                className="block text-sm font-medium text-navy-900"
              >
                Estimated fare per seat (INR)
              </label>
              <input
                id="ride-fare"
                type="number"
                min={0}
                step={5}
                value={estimatedFare}
                onChange={(event) => {
                  setEstimatedFare(event.target.value);
                  if (errors.estimatedFare)
                    setErrors((p) => ({ ...p, estimatedFare: undefined }));
                }}
                className={`${inputClass(Boolean(errors.estimatedFare))} tabular-nums`}
              />
              {errors.estimatedFare && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.estimatedFare}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="ride-vehicle"
              className="block text-sm font-medium text-navy-900"
            >
              Vehicle (optional)
            </label>
            <input
              id="ride-vehicle"
              type="text"
              value={vehicleInfo}
              onChange={(event) => setVehicleInfo(event.target.value)}
              placeholder="Silver hatchback · AC"
              className={inputClass(false)}
            />
          </div>

          <div>
            <label
              htmlFor="ride-notes"
              className="block text-sm font-medium text-navy-900"
            >
              Pickup notes (optional)
            </label>
            <textarea
              id="ride-notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Meet near the main bus bay 5 minutes before departure."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[14.5px] text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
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
              {isEditing ? 'Save changes' : 'Publish ride'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
