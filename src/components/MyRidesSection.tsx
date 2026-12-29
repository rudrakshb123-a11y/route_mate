import { useMemo, useState } from 'react';
import { CarFront, Plus } from 'lucide-react';
import type { Ride, RideRequest } from '../types/commute';
import { RideCard } from './RideCard';

interface MyRidesSectionProps {
  rides: Ride[];
  currentUserId: string;
  incomingRequests: RideRequest[];
  loading: boolean;
  onOpenCreateRide: () => void;
  onEditRide: (ride: Ride) => void;
  onCancelRide: (ride: Ride) => void;
  onViewRequests: () => void;
}

type StatusFilter = 'active' | 'cancelled' | 'all';

export function MyRidesSection({
  rides,
  currentUserId,
  incomingRequests,
  loading,
  onOpenCreateRide,
  onEditRide,
  onCancelRide,
  onViewRequests,
}: MyRidesSectionProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');

  const pendingByRide = useMemo(() => {
    const map = new Map<string, number>();
    for (const req of incomingRequests) {
      if (req.status === 'pending') {
        map.set(req.rideId, (map.get(req.rideId) ?? 0) + 1);
      }
    }
    return map;
  }, [incomingRequests]);

  const filteredRides = useMemo(() => {
    if (statusFilter === 'all') return rides;
    return rides.filter((ride) => ride.status === statusFilter);
  }, [rides, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter my rides"
          className="inline-flex rounded-lg bg-slate-200/70 p-1"
        >
          {(
            [
              { id: 'active', label: 'Active' },
              { id: 'cancelled', label: 'Cancelled' },
              { id: 'all', label: 'All' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] rounded-md px-4 text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenCreateRide}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New ride
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <CarFront
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-base font-semibold text-navy-900">
            {statusFilter === 'cancelled'
              ? 'No cancelled rides'
              : 'You have not posted any rides yet'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Offer open seats on your regular commute to split fuel costs with
            verified students.
          </p>
          <button
            type="button"
            onClick={onOpenCreateRide}
            className="mt-5 min-h-[40px] rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
          >
            Post your first ride
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRides.map((ride) => (
            <RideCard
              key={ride.id}
              ride={ride}
              currentUserId={currentUserId}
              pendingRequestCount={pendingByRide.get(ride.id) ?? 0}
              onEditRide={onEditRide}
              onCancelRide={onCancelRide}
              onViewRequests={onViewRequests}
            />
          ))}
        </div>
      )}
    </div>
  );
}
