import type { UserRoleType } from './auth';

export type DashboardSection =
  | 'overview'
  | 'find-rides'
  | 'my-rides'
  | 'requests'
  | 'profile';

export type RideStatus = 'active' | 'cancelled' | 'completed';

export type RideRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export interface UserProfile {
  uid: string;
  fullname: string;
  email: string;
  institution: string;
  userType: UserRoleType;
  verified: boolean;
  createdAt: Date | null;
}

export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverEmail: string;
  institution: string;
  pickup: string;
  destination: string;
  departureTime: Date;
  totalSeats: number;
  availableSeats: number;
  estimatedFare: number;
  vehicleInfo: string;
  notes: string;
  status: RideStatus;
  createdAt: Date | null;
}

export interface RideFormValues {
  pickup: string;
  destination: string;
  departureTime: string; // datetime-local string
  totalSeats: number;
  estimatedFare: number;
  vehicleInfo: string;
  notes: string;
}

export interface RideRequest {
  id: string;
  rideId: string;
  rideOwnerId: string;
  passengerId: string;
  passengerName: string;
  passengerEmail: string;
  pickup: string;
  destination: string;
  departureTime: Date | null;
  seatsRequested: number;
  estimatedFare: number;
  note: string;
  status: RideRequestStatus;
  createdAt: Date | null;
}

export interface ActionFeedback {
  tone: 'error' | 'info' | 'success';
  title: string;
  message: string;
}
