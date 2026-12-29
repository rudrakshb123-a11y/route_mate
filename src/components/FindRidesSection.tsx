import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { Ride, RideRequest } from '../types/commute';
import { RideCard } from './RideCard';

interface FindRidesSectionProps {
  rides: Ride[];
  currentUserId: string;
  outgoingRequests: RideRequest[];
  incomingRequests: RideRequest[];
  loading: boolean;
  initialPickup?: string;
  initialDestination?: string;
  onRequestSeat: (ride: Ride) => void;
  onEditRide: (ride: Ride) => void;
  onCancelRide: (ride: Ride) => void;
  onViewRequests: () => void;
  onOpenCreateRide: () => void;
}

type SortOption = 'soonest' | 'lowest-fare' | 'most-seats';

export function FindRidesSection({
  rides,
  currentUserId,
  outgoingRequests,
  incomingRequests,
  loading,
  initialPickup = '',
  initialDestination = '',
  onRequestSeat,
  onEditRide,
  onCancelRide,
  onViewRequests,
  onOpenCreateRide,
}: FindRidesSectionProps) {
  const [pickupQuery, setPickupQuery] = useState(initialPickup);
  const [destinationQuery, setDestinationQuery] = useState(initialDestination);
  const [minSeats, setMinSeats] = useState(1);
  const [sortBy, setSortBy] = useState<SortOption>('soonest');

  const requestByRide = useMemo(() => {
    const map = new Map<string, RideRequest>();
    for (const req of outgoingRequests) {
      if (!map.has(req.rideId)) map.set(req.rideId, req);
    }
    return map;
  }, [outgoingRequests]);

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
    const pTerm = pickupQuery.trim().toLowerCase();
    const dTerm = destinationQuery.trim().toLowerCase();

    return rides
      .filter((ride) => {
        if (ride.status !== 'active') return false;
        if (ride.availableSeats < minSeats) return false;
        if (pTerm && !ride.pickup.toLowerCase().includes(pTerm)) return false;
        if (dTerm && !ride.destination.toLowerCase().includes(dTerm)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'lowest-fare') return a.estimatedFare - b.estimatedFare;
        if (sortBy === 'most-seats') return b.availableSeats - a.availableSeats;
        return a.departureTime.getTime() - b.departureTime.getTime();
      });
  }, [rides, pickupQuery, destinationQuery, minSeats, sortBy]);

  const hasActiveFilters =
    pickupQuery.trim().length > 0 ||
    destinationQuery.trim().length > 0 ||
    minSeats > 1;

  const resetFilters = () => {
    setPickupQuery('');
    setDestinationQuery('');
    setMinSeats(1);
    setSortBy('soonest');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_140px_170px_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="search-pickup"
              className="block text-xs font-medium text-slate-600"
            >
              Pickup
            </label>
            <input
              id="search-pickup"
              type="text"
              value={pickupQuery}
              onChange={(event) => setPickupQuery(event.target.value)}
              placeholder="Filter by pickup…"
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="search-destination"
              className="block text-xs font-medium text-slate-600"
            >
              Destination
            </label>
            <input
              id="search-destination"
              type="text"
              value={destinationQuery}
              onChange={(event) => setDestinationQuery(event.target.value)}
              placeholder="Filter by destination…"
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="search-seats"
              className="block text-xs font-medium text-slate-600"
            >
              Min seats
            </label>
            <select
              id="search-seats"
              value={minSeats}
              onChange={(event) => setMinSeats(Number(event.target.value))}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy-900 tabular-nums focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            >
              {[1, 2, 3, 4].map((count) => (
                <option key={count} value={count}>
                  {count}+ {count === 1 ? 'seat' : 'seats'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="search-sort"
              className="block text-xs font-medium text-slate-600"
            >
              Sort by
            </label>
            <select
              id="search-sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-navy-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            >
              <option value="soonest">Soonest departure</option>
              <option value="lowest-fare">Lowest fare</option>
              <option value="most-seats">Most seats open</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </section>

      <div className="flex items-center justify-between text-sm text-slate-600">
        <p className="tabular-nums">
          {loading
            ? 'Loading available rides…'
            : `${filteredRides.length} ${filteredRides.length === 1 ? 'ride' : 'rides'} found`}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Search
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-base font-semibold text-navy-900">
            {hasActiveFilters
              ? 'No rides match those filters'
              : 'No available rides right now'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try clearing your pickup or destination search, or post a ride of your own.'
              : 'Post your next commute so students heading the same way can share seats.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreateRide}
              className="min-h-[40px] rounded-lg bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Post a ride
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRides.map((ride) => (
            <RideCard
              key={ride.id}
              ride={ride}
              currentUserId={currentUserId}
              myRequest={requestByRide.get(ride.id)}
              pendingRequestCount={pendingByRide.get(ride.id) ?? 0}
              onRequestSeat={onRequestSeat}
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
