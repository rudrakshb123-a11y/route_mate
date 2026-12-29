import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  COLLECTIONS,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  Ride,
  RideRequest,
  RideRequestStatus,
  UserProfile,
} from '../types/commute';

function parseOptionalDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function parseNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function parseRequestStatus(value: unknown): RideRequestStatus {
  if (
    value === 'accepted' ||
    value === 'rejected' ||
    value === 'cancelled' ||
    value === 'pending'
  ) {
    return value;
  }
  return 'pending';
}

function normalizeRequest(
  snapshot: QueryDocumentSnapshot<DocumentData>,
): RideRequest {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    rideId: String(data.rideId ?? ''),
    rideOwnerId: String(data.rideOwnerId ?? data.driverId ?? data.ownerId ?? ''),
    passengerId: String(data.passengerId ?? data.riderId ?? data.userId ?? ''),
    passengerName: String(data.passengerName ?? data.riderName ?? 'Student'),
    passengerEmail: String(data.passengerEmail ?? ''),
    pickup: String(data.pickup ?? data.origin ?? ''),
    destination: String(data.destination ?? data.dropoff ?? ''),
    departureTime: parseOptionalDate(data.departureTime ?? data.departure),
    seatsRequested: Math.max(1, parseNumber(data.seatsRequested ?? data.seats, 1)),
    estimatedFare: Math.max(0, parseNumber(data.estimatedFare ?? data.fare, 0)),
    note: String(data.note ?? data.message ?? ''),
    status: parseRequestStatus(data.status),
    createdAt: parseOptionalDate(data.createdAt),
  };
}

export function subscribeToOutgoingRequests(
  userId: string,
  onData: (requests: RideRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  if (!db || !userId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.rideRequests),
    where('passengerId', '==', userId),
    limit(60),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const requests = snapshot.docs
        .map(normalizeRequest)
        .sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
        );
      onData(requests);
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.LIST,
          COLLECTIONS.rideRequests,
        );
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToIncomingRequests(
  ownerId: string,
  onData: (requests: RideRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  if (!db || !ownerId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.rideRequests),
    where('rideOwnerId', '==', ownerId),
    limit(60),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const requests = snapshot.docs
        .map(normalizeRequest)
        .sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
        );
      onData(requests);
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.LIST,
          COLLECTIONS.rideRequests,
        );
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createRideRequest(
  ride: Ride,
  profile: UserProfile,
  seatsRequested: number,
  note: string,
): Promise<string> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  if (ride.driverId === profile.uid) {
    throw new Error('You cannot request a seat on your own ride.');
  }

  if (seatsRequested < 1 || seatsRequested > ride.availableSeats) {
    throw new Error(
      `Request between 1 and ${ride.availableSeats} available seat${ride.availableSeats === 1 ? '' : 's'}.`,
    );
  }

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.rideRequests), {
      rideId: ride.id,
      rideOwnerId: ride.driverId,
      passengerId: profile.uid,
      passengerName: profile.fullname,
      passengerEmail: profile.email,
      pickup: ride.pickup,
      destination: ride.destination,
      departureTime: Timestamp.fromDate(ride.departureTime),
      seatsRequested,
      estimatedFare: ride.estimatedFare,
      note: note.trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.rideRequests);
  }
}

export async function acceptRideRequest(request: RideRequest): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const requestRef = doc(db, COLLECTIONS.rideRequests, request.id);
  const rideRef = doc(db, COLLECTIONS.rides, request.rideId);

  try {
    await runTransaction(db, async (transaction) => {
      const requestSnap = await transaction.get(requestRef);
      if (!requestSnap.exists()) {
        throw new Error('This ride request no longer exists.');
      }
      const reqData = requestSnap.data();
      if (reqData.status !== 'pending') {
        throw new Error('Only pending requests can be accepted.');
      }

      const rideSnap = await transaction.get(rideRef);
      if (!rideSnap.exists()) {
        throw new Error('The linked ride no longer exists.');
      }
      const rideData = rideSnap.data();
      if (rideData.status !== 'active') {
        throw new Error('Cannot accept a request for an inactive ride.');
      }

      const currentSeats = parseNumber(
        rideData.availableSeats ?? rideData.seatsAvailable ?? rideData.seats,
        0,
      );
      const requested = Math.max(
        1,
        parseNumber(reqData.seatsRequested ?? request.seatsRequested, 1),
      );

      if (currentSeats < requested) {
        throw new Error(
          `Only ${currentSeats} seat${currentSeats === 1 ? '' : 's'} remain on this ride.`,
        );
      }

      transaction.update(rideRef, {
        availableSeats: currentSeats - requested,
        updatedAt: serverTimestamp(),
      });
      transaction.update(requestRef, {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${COLLECTIONS.rideRequests}/${request.id}`,
    );
  }
}

export async function rejectRideRequest(requestId: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const requestPath = `${COLLECTIONS.rideRequests}/${requestId}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.rideRequests, requestId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, requestPath);
  }
}

export async function cancelRideRequest(requestId: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const requestPath = `${COLLECTIONS.rideRequests}/${requestId}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.rideRequests, requestId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, requestPath);
  }
}
