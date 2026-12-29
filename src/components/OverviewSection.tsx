import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Compass,
  Loader2,
  MailCheck,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type {
  DashboardSection,
  Ride,
  RideRequest,
  UserProfile,
} from '../types/commute';
import { getUserRoleLabel } from '../utils/formatters';
import { RideCard } from './RideCard';

interface OverviewSectionProps {
  profile: UserProfile;
  availableRides: Ride[];
  myRides: Ride[];
  outgoingRequests: RideRequest[];
  incomingRequests: RideRequest[];
  loading: boolean;
  onQuickSearch: (pickup: string, destination: string) => void;
  onNavigate: (section: DashboardSection) => void;
  onOpenCreateRide: () => void;
  onRequestSeat: (ride: Ride) => void;
  onEditRide: (ride: Ride) => void;
  onCancelRide: (ride: Ride) => void;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  resendingVerification: boolean;
  refreshingVerification: boolean;
}

export function OverviewSection({
  profile,
  availableRides,
  myRides,
  outgoingRequests,
  incomingRequests,
  loading,
  onQuickSearch,
  onNavigate,
  onOpenCreateRide,
  onRequestSeat,
  onEditRide,
  onCancelRide,
  onResendVerification,
  onRefreshVerification,
  resendingVerification,
  refreshingVerification,
}: OverviewSectionProps) {
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');

  const activeMyRides = myRides.filter((ride) => ride.status === 'active').length;
  const pendingIncoming = incomingRequests.filter(
    (req) => req.status === 'pending',
  ).length;
  const activeOutgoing = outgoingRequests.filter(
    (req) => req.status === 'pending' || req.status === 'accepted',
  ).length;
  const otherOpenRides = availableRides.filter(
    (ride) => ride.status === 'active' && ride.availableSeats > 0,
  );
  const featuredRides = otherOpenRides.slice(0, 4);

  const requestByRide = new Map<string, RideRequest>();
  for (const request of outgoingRequests) {
    if (!requestByRide.has(request.rideId)) {
      requestByRide.set(request.rideId, request);
    }
  }

  const pendingByRide = new Map<string, number>();
  for (const request of incomingRequests) {
    if (request.status === 'pending') {
      pendingByRide.set(
        request.rideId,
        (pendingByRide.get(request.rideId) ?? 0) + 1,
      );
    }
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onQuickSearch(pickup.trim(), destination.trim());
  };

  return (
    <div className="space-y-6">
      {/* Profile & campus verification summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[13px] font-medium text-teal-700">
            {getUserRoleLabel(profile.userType)}
            {profile.institution ? (
              <>
                {' '}
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>{' '}
                {profile.institution}
              </>
            ) : null}
          </p>
          <h2 className="mt-1 text-[1.4rem] sm:text-[1.6rem] font-bold tracking-[-0.02em] text-navy-900">
            Welcome back, {profile.fullname}
          </h2>
          <p className="mt-1.5 text-[13.5px] text-slate-600 inline-flex items-center gap-1.5">
            {profile.verified ? (
              <>
                <MailCheck
                  className="h-4 w-4 text-teal-600 shrink-0"
                  aria-hidden="true"
                />
                <span>Campus email verified ({profile.email})</span>
              </>
            ) : (
              <>
                <ShieldAlert
                  className="h-4 w-4 text-amber-600 shrink-0"
                  aria-hidden="true"
                />
                <span>Verification pending for {profile.email}</span>
              </>
            )}
          </p>
        </div>

        {!profile.verified && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResendVerification}
              disabled={resendingVerification}
              className="min-h-[38px] inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 text-[13px] font-semibold text-white hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65"
            >
              {resendingVerification && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Resend email
            </button>
            <button
              type="button"
              onClick={onRefreshVerification}
              disabled={refreshingVerification}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-semibold text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingVerification ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        )}
      </section>

      {/* Live Firestore KPI strip */}
      <section
        aria-label="Commute metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <button
          type="button"
          onClick={() => onNavigate('find-rides')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-teal-300 transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-slate-500">Available rides</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">
            {loading ? '—' : otherOpenRides.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('my-rides')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-teal-300 transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-slate-500">My active rides</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">
            {loading ? '—' : activeMyRides}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('requests')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-teal-300 transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-slate-500">
            Incoming requests
          </p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-teal-700 tabular-nums">
            {loading ? '—' : pendingIncoming}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('requests')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-teal-300 transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-slate-500">My requests</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">
            {loading ? '—' : activeOutgoing}
          </p>
        </button>
      </section>

      {/* Quick search strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end"
        >
          <div>
            <label
              htmlFor="overview-pickup"
              className="block text-xs font-medium text-slate-600"
            >
              Pickup location
            </label>
            <input
              id="overview-pickup"
              type="text"
              value={pickup}
              onChange={(event) => setPickup(event.target.value)}
              placeholder="e.g., North Gate or Metro Station"
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="overview-destination"
              className="block text-xs font-medium text-slate-600"
            >
              Destination
            </label>
            <input
              id="overview-destination"
              type="text"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="e.g., Science Block or South Campus"
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Search rides
          </button>
        </form>
      </section>

      {/* Featured upcoming rides */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold tracking-[-0.015em] text-navy-900">
            Upcoming available rides
          </h3>
          {otherOpenRides.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('find-rides')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
            >
              View all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : featuredRides.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Compass
              className="mx-auto h-8 w-8 text-slate-400"
              aria-hidden="true"
            />
            <h4 className="mt-3 text-base font-semibold text-navy-900">
              No active rides listed yet
            </h4>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              When students publish rides to your Firestore rides collection,
              they will appear here in real time.
            </p>
            <button
              type="button"
              onClick={onOpenCreateRide}
              className="mt-5 min-h-[42px] inline-flex items-center justify-center rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Post the first ride
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {featuredRides.map((ride) => (
              <RideCard
                key={ride.id}
                ride={ride}
                currentUserId={profile.uid}
                myRequest={requestByRide.get(ride.id)}
                pendingRequestCount={pendingByRide.get(ride.id) ?? 0}
                onRequestSeat={onRequestSeat}
                onEditRide={onEditRide}
                onCancelRide={onCancelRide}
                onViewRequests={() => onNavigate('requests')}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
