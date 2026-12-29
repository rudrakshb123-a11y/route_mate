import { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import type { RideRequest, RideRequestStatus } from '../types/commute';
import { formatDepartureDateTime, formatFare } from '../utils/formatters';

interface RequestsSectionProps {
  incomingRequests: RideRequest[];
  outgoingRequests: RideRequest[];
  loading: boolean;
  onAcceptRequest: (request: RideRequest) => Promise<void>;
  onRejectRequest: (request: RideRequest) => Promise<void>;
  onCancelRequest: (request: RideRequest) => Promise<void>;
  onFindRides: () => void;
}

type RequestsTab = 'incoming' | 'outgoing';

function renderStatusLabel(status: RideRequestStatus) {
  switch (status) {
    case 'accepted':
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-teal-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Accepted
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-red-700">
          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Rejected
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-600">
          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Cancelled
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-amber-700">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          Pending
        </span>
      );
  }
}

export function RequestsSection({
  incomingRequests,
  outgoingRequests,
  loading,
  onAcceptRequest,
  onRejectRequest,
  onCancelRequest,
  onFindRides,
}: RequestsSectionProps) {
  const [activeTab, setActiveTab] = useState<RequestsTab>('incoming');
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingIncomingCount = incomingRequests.filter(
    (req) => req.status === 'pending',
  ).length;

  const list = activeTab === 'incoming' ? incomingRequests : outgoingRequests;

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Request queues"
        className="inline-flex rounded-lg bg-slate-200/70 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'incoming'}
          onClick={() => setActiveTab('incoming')}
          className={`min-h-[38px] rounded-md px-4 text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
            activeTab === 'incoming'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Incoming ({pendingIncomingCount} pending)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'outgoing'}
          onClick={() => setActiveTab('outgoing')}
          className={`min-h-[38px] rounded-md px-4 text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
            activeTab === 'outgoing'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          My requests ({outgoingRequests.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Inbox
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-base font-semibold text-navy-900">
            {activeTab === 'incoming'
              ? 'No incoming seat requests yet'
              : 'You have not requested any seats'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            {activeTab === 'incoming'
              ? 'When passengers request a seat on rides you publish, you can approve or decline them here.'
              : 'Browse active student carpools to request a seat on your next commute.'}
          </p>
          {activeTab === 'outgoing' && (
            <button
              type="button"
              onClick={onFindRides}
              className="mt-5 min-h-[40px] rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Find rides
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {list.map((request) => {
            const isBusy = busyId === request.id;

            return (
              <article
                key={request.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[15.5px] font-display font-bold text-navy-900">
                      <span>{request.pickup || 'Route pickup'}</span>
                      <ArrowRight
                        className="h-4 w-4 text-teal-600 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{request.destination || 'Destination'}</span>
                    </div>

                    <p className="mt-1.5 text-[13px] text-slate-600 tabular-nums">
                      {activeTab === 'incoming' ? (
                        <>
                          Passenger:{' '}
                          <span className="font-medium text-navy-900">
                            {request.passengerName}
                          </span>
                          {request.passengerEmail
                            ? ` (${request.passengerEmail})`
                            : ''}
                          {' · '}
                        </>
                      ) : null}
                      {request.departureTime
                        ? `${formatDepartureDateTime(request.departureTime)} · `
                        : ''}
                      {request.seatsRequested}{' '}
                      {request.seatsRequested === 1 ? 'seat' : 'seats'} ·{' '}
                      {formatFare(request.estimatedFare * request.seatsRequested)}
                    </p>

                    {request.note && (
                      <p className="mt-2.5 text-[13.5px] leading-[1.55] text-slate-600">
                        “{request.note}”
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">{renderStatusLabel(request.status)}</div>
                </div>

                {activeTab === 'incoming' && request.status === 'pending' && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(request.id, () => onRejectRequest(request))
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-semibold text-navy-900 hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(request.id, () => onAcceptRequest(request))
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 text-[13px] font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isBusy ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Accept request
                    </button>
                  </div>
                )}

                {activeTab === 'outgoing' && request.status === 'pending' && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(request.id, () => onCancelRequest(request))
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isBusy && (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      Cancel request
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
