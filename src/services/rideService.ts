import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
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
  RideFormValues,
  RideStatus,
  UserProfile,
} from '../types/commute';

function parseDate(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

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

function parseRideStatus(value: unknown): RideStatus {
  if (value === 'cancelled' || value === 'completed' || value === 'active') {
    return value;
  }
  return 'active';
}

function normalizeRide(snapshot: QueryDocumentSnapshot<DocumentData>): Ride {
  const data = snapshot.data();
  const totalSeats = Math.max(
    1,
    parseNumber(data.totalSeats ?? data.seats ?? data.availableSeats, 1),
  );
  const availableSeats = Math.max(
    0,
    parseNumber(data.availableSeats ?? data.seatsAvailable ?? data.seats, totalSeats),
  );

  return {
    id: snapshot.id,
    driverId: String(data.driverId ?? data.ownerId ?? data.createdBy ?? data.userId ?? ''),
    driverName: String(data.driverName ?? data.ownerName ?? 'RouteMate student'),
    driverEmail: String(data.driverEmail ?? ''),
    institution: String(data.institution ?? data.campus ?? ''),
    pickup: String(data.pickup ?? data.origin ?? data.from ?? 'Unspecified pickup'),
    destination: String(
      data.destination ?? data.dropoff ?? data.to ?? 'Unspecified destination',
    ),
    departureTime: parseDate(data.departureTime ?? data.departure ?? data.date),
    totalSeats,
    availableSeats,
    estimatedFare: Math.max(
      0,
      parseNumber(data.estimatedFare ?? data.fare ?? data.price, 0),
    ),
    vehicleInfo: String(data.vehicleInfo ?? data.vehicle ?? ''),
    notes: String(data.notes ?? data.note ?? ''),
    status: parseRideStatus(data.status),
    createdAt: parseOptionalDate(data.createdAt),
  };
}

export function subscribeToAvailableRides(
  onData: (rides: Ride[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.rides),
    where('status', '==', 'active'),
    limit(60),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rides = snapshot.docs
        .map(normalizeRide)
        .sort((a, b) => a.departureTime.getTime() - b.departureTime.getTime());
      onData(rides);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTIONS.rides);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToMyRides(
  userId: string,
  onData: (rides: Ride[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  if (!db || !userId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.rides),
    where('driverId', '==', userId),
    limit(60),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rides = snapshot.docs
        .map(normalizeRide)
        .sort((a, b) => b.departureTime.getTime() - a.departureTime.getTime());
      onData(rides);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTIONS.rides);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createRide(
  profile: UserProfile,
  values: RideFormValues,
): Promise<string> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const departureDate = new Date(values.departureTime);
  if (Number.isNaN(departureDate.getTime())) {
    throw new Error('Enter a valid departure date and time.');
  }

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.rides), {
      driverId: profile.uid,
      ownerId: profile.uid,
      driverName: profile.fullname,
      driverEmail: profile.email,
      institution: profile.institution,
      pickup: values.pickup.trim(),
      destination: values.destination.trim(),
      departureTime: Timestamp.fromDate(departureDate),
      totalSeats: values.totalSeats,
      availableSeats: values.totalSeats,
      estimatedFare: values.estimatedFare,
      vehicleInfo: values.vehicleInfo.trim(),
      notes: values.notes.trim(),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTIONS.rides);
  }
}

export async function updateRide(
  existing: Ride,
  values: RideFormValues,
): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const departureDate = new Date(values.departureTime);
  if (Number.isNaN(departureDate.getTime())) {
    throw new Error('Enter a valid departure date and time.');
  }

  const bookedSeats = Math.max(0, existing.totalSeats - existing.availableSeats);
  const nextAvailable = Math.max(0, values.totalSeats - bookedSeats);
  const ridePath = `${COLLECTIONS.rides}/${existing.id}`;

  try {
    await updateDoc(doc(db, COLLECTIONS.rides, existing.id), {
      pickup: values.pickup.trim(),
      destination: values.destination.trim(),
      departureTime: Timestamp.fromDate(departureDate),
      totalSeats: values.totalSeats,
      availableSeats: nextAvailable,
      estimatedFare: values.estimatedFare,
      vehicleInfo: values.vehicleInfo.trim(),
      notes: values.notes.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, ridePath);
  }
}

export async function cancelRide(rideId: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const ridePath = `${COLLECTIONS.rides}/${rideId}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.rides, rideId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, ridePath);
  }
}
