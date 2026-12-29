import {
  ArrowRight,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Edit3,
  Users,
  XCircle,
} from 'lucide-react';
import type { Ride, RideRequest } from '../types/commute';
import { formatDepartureDateTime, formatFare } from '../utils/formatters';

interface RideCardProps {
  ride: Ride;
  currentUserId: string;
  myRequest?: RideRequest;
  pendingRequestCount?: number;
  onRequestSeat?: (ride: Ride) => void;
  onEditRide?: (ride: Ride) => void;
  onCancelRide?: (ride: Ride) => void;
  onViewRequests?: () => void;
}

export function RideCard({
  ride,
  currentUserId,
  myRequest,
  pendingRequestCount = 0,
  onRequestSeat,
  onEditRide,
  onCancelRide,
  onViewRequests,
}: RideCardProps) {
  const isOwner = ride.driverId === currentUserId;
  const isCancelled = ride.status === 'cancelled';
  const isCompleted = ride.status === 'completed';
  const isFull = ride.availableSeats <= 0;
  const canRequest =
    !isOwner &&
    !isCancelled &&
    !isCompleted &&
    !isFull &&
    (!myRequest || myRequest.status === 'cancelled' || myRequest.status === 'rejected');

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          {/* Clean route heading */}
          <div className="flex flex-wrap items-center gap-2 text-[16.5px] font-display font-bold tracking-[-0.015em] text-navy-900">
            <span className="break-words">{ride.pickup}</span>
            <ArrowRight
              className="h-4 w-4 text-teal-600 shrink-0"
              aria-hidden="true"
            />
            <span className="break-words">{ride.destination}</span>
          </div>

          {/* Unboxed metadata with typographic separators */}
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-600">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarClock
                className="h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              {formatDepartureDateTime(ride.departureTime)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>{isOwner ? 'Posted by you' : ride.driverName}</span>
            {ride.institution && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{ride.institution}</span>
              </>
            )}
            {ride.vehicleInfo && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <CarFront
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  {ride.vehicleInfo}
                </span>
              </>
            )}
          </div>

          {ride.notes && (
            <p className="mt-2.5 text-[13.5px] leading-[1.55] text-slate-600 max-w-[65ch]">
              {ride.notes}
            </p>
          )}
        </div>

        {/* Right tabular fare & seats summary */}
        <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 sm:text-right shrink-0 border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0">
          <p className="font-mono text-lg font-bold text-navy-900 tabular-nums">
            {formatFare(ride.estimatedFare)}
            <span className="font-sans text-xs font-normal text-slate-500">
              {ride.estimatedFare > 0 ? ' / seat' : ''}
            </span>
          </p>
          <p className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-600 tabular-nums">
            <Users className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            {ride.availableSeats} of {ride.totalSeats} seats left
          </p>
        </div>
      </div>

      {/* Footer status & actions */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] font-medium">
          {isCancelled ? (
            <span className="inline-flex items-center gap-1.5 text-red-700">
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Cancelled
            </span>
          ) : isCompleted ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Completed
            </span>
          ) : myRequest?.status === 'pending' ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              Request pending ({myRequest.seatsRequested}{' '}
              {myRequest.seatsRequested === 1 ? 'seat' : 'seats'})
            </span>
          ) : myRequest?.status === 'accepted' ? (
            <span className="inline-flex items-center gap-1.5 text-teal-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Seat confirmed ({myRequest.seatsRequested})
            </span>
          ) : isFull ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              No seats remaining
            </span>
          ) : isOwner && pendingRequestCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-teal-700 tabular-nums">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              {pendingRequestCount} pending{' '}
              {pendingRequestCount === 1 ? 'request' : 'requests'}
            </span>
          ) : (
            <span className="text-slate-500">Open for requests</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <>
              {pendingRequestCount > 0 && onViewRequests && (
                <button
                  type="button"
                  onClick={onViewRequests}
                  className="min-h-[38px] inline-flex items-center justify-center rounded-lg border border-teal-200 bg-teal-50 px-3.5 text-[13px] font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Review requests
                </button>
              )}
              {!isCancelled && !isCompleted && onEditRide && (
                <button
                  type="button"
                  onClick={() => onEditRide(ride)}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-[13px] font-semibold text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
              )}
              {!isCancelled && !isCompleted && onCancelRide && (
                <button
                  type="button"
                  onClick={() => onCancelRide(ride)}
                  className="min-h-[38px] inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3.5 text-[13px] font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel ride
                </button>
              )}
            </>
          ) : canRequest && onRequestSeat ? (
            <button
              type="button"
              onClick={() => onRequestSeat(ride)}
              className="min-h-[38px] inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 text-[13px] font-semibold text-white hover:bg-teal-700 active:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
            >
              Request seat
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
