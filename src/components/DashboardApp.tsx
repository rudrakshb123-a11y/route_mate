import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import {
  extractReadableError,
  logoutCurrentUser,
  refreshCurrentUser,
  resendCampusVerification,
  updateUserProfile,
} from '../services/authService';
import {
  acceptRideRequest,
  cancelRideRequest,
  createRideRequest,
  rejectRideRequest,
  subscribeToIncomingRequests,
  subscribeToOutgoingRequests,
} from '../services/requestService';
import {
  cancelRide,
  createRide,
  subscribeToAvailableRides,
  subscribeToMyRides,
  updateRide,
} from '../services/rideService';
import type { UserRoleType } from '../types/auth';
import type {
  ActionFeedback,
  DashboardSection,
  Ride,
  RideFormValues,
  RideRequest,
  UserProfile,
} from '../types/commute';
import { DashboardLayout } from './DashboardLayout';
import { FindRidesSection } from './FindRidesSection';
import { MyRidesSection } from './MyRidesSection';
import { OverviewSection } from './OverviewSection';
import { ProfileSection } from './ProfileSection';
import { RequestSeatModal } from './RequestSeatModal';
import { RequestsSection } from './RequestsSection';
import { RideFormModal } from './RideFormModal';

interface DashboardAppProps {
  user: User;
  profile: UserProfile;
  onProfileChange: (nextProfile: UserProfile) => void;
  onUserRefreshed: (user: User) => void;
}

export function DashboardApp({
  user,
  profile,
  onProfileChange,
  onUserRefreshed,
}: DashboardAppProps) {
  const [section, setSection] = useState<DashboardSection>('overview');
  const [searchSeed, setSearchSeed] = useState({
    pickup: '',
    destination: '',
    key: 0,
  });

  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<RideRequest[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<RideRequest[]>([]);

  const [ridesLoaded, setRidesLoaded] = useState(false);
  const [myRidesLoaded, setMyRidesLoaded] = useState(false);
  const [outgoingLoaded, setOutgoingLoaded] = useState(false);
  const [incomingLoaded, setIncomingLoaded] = useState(false);

  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [rideModalState, setRideModalState] = useState<{
    open: boolean;
    ride: Ride | null;
  }>({ open: false, ride: null });
  const [requestModalRide, setRequestModalRide] = useState<Ride | null>(null);
  const [rideToCancel, setRideToCancel] = useState<Ride | null>(null);
  const [cancellingRide, setCancellingRide] = useState(false);

  const [resendingVerification, setResendingVerification] = useState(false);
  const [refreshingVerification, setRefreshingVerification] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const uid = user.uid;

  useEffect(() => {
    const showListenerError = (scope: string) => (error: Error) => {
      setFeedback({
        tone: 'error',
        title: `Unable to load ${scope}`,
        message: extractReadableError(error),
      });
    };

    const unsubAvailable = subscribeToAvailableRides(
      (rides) => {
        setAvailableRides(rides);
        setRidesLoaded(true);
      },
      (error) => {
        setRidesLoaded(true);
        showListenerError('available rides')(error);
      },
    );

    const unsubMine = subscribeToMyRides(
      uid,
      (rides) => {
        setMyRides(rides);
        setMyRidesLoaded(true);
      },
      (error) => {
        setMyRidesLoaded(true);
        showListenerError('your rides')(error);
      },
    );

    const unsubOutgoing = subscribeToOutgoingRequests(
      uid,
      (requests) => {
        setOutgoingRequests(requests);
        setOutgoingLoaded(true);
      },
      (error) => {
        setOutgoingLoaded(true);
        showListenerError('your ride requests')(error);
      },
    );

    const unsubIncoming = subscribeToIncomingRequests(
      uid,
      (requests) => {
        setIncomingRequests(requests);
        setIncomingLoaded(true);
      },
      (error) => {
        setIncomingLoaded(true);
        showListenerError('incoming requests')(error);
      },
    );

    return () => {
      unsubAvailable();
      unsubMine();
      unsubOutgoing();
      unsubIncoming();
    };
  }, [uid]);

  const pendingIncomingCount = incomingRequests.filter(
    (req) => req.status === 'pending',
  ).length;

  const isLoading =
    !ridesLoaded || !myRidesLoaded || !outgoingLoaded || !incomingLoaded;

  const handleSaveRide = async (values: RideFormValues) => {
    try {
      if (rideModalState.ride) {
        await updateRide(rideModalState.ride, values);
        setFeedback({
          tone: 'success',
          title: 'Ride updated',
          message: `${values.pickup} to ${values.destination} has been updated in Firestore.`,
        });
      } else {
        await createRide(profile, values);
        setFeedback({
          tone: 'success',
          title: 'Ride published',
          message: `${values.pickup} to ${values.destination} is now visible to RouteMate students.`,
        });
      }
    } catch (error) {
      throw new Error(extractReadableError(error));
    }
  };

  const handleConfirmCancelRide = async () => {
    if (!rideToCancel) return;
    setCancellingRide(true);
    try {
      await cancelRide(rideToCancel.id);
      setFeedback({
        tone: 'info',
        title: 'Ride cancelled',
        message: `${rideToCancel.pickup} to ${rideToCancel.destination} has been marked as cancelled.`,
      });
      setRideToCancel(null);
    } catch (error) {
      setFeedback({
        tone: 'error',
        title: 'Unable to cancel ride',
        message: extractReadableError(error),
      });
    } finally {
      setCancellingRide(false);
    }
  };

  const handleCreateRequest = async (seatsRequested: number, note: string) => {
    if (!requestModalRide) return;
    try {
      await createRideRequest(requestModalRide, profile, seatsRequested, note);
      setFeedback({
        tone: 'success',
        title: 'Request sent',
        message: `Your request for ${seatsRequested} ${seatsRequested === 1 ? 'seat' : 'seats'} has been sent to ${requestModalRide.driverName}.`,
      });
    } catch (error) {
      throw new Error(extractReadableError(error));
    }
  };

  const handleAcceptRequest = async (request: RideRequest) => {
    try {
      await acceptRideRequest(request);
      setFeedback({
        tone: 'success',
        title: 'Request accepted',
        message: `Confirmed ${request.seatsRequested} ${request.seatsRequested === 1 ? 'seat' : 'seats'} for ${request.passengerName}.`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        title: 'Unable to accept request',
        message: extractReadableError(error),
      });
    }
  };

  const handleRejectRequest = async (request: RideRequest) => {
    try {
      await rejectRideRequest(request.id);
      setFeedback({
        tone: 'info',
        title: 'Request rejected',
        message: `Declined seat request from ${request.passengerName}.`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        title: 'Unable to reject request',
        message: extractReadableError(error),
      });
    }
  };

  const handleCancelRequest = async (request: RideRequest) => {
    try {
      await cancelRideRequest(request.id);
      setFeedback({
        tone: 'info',
        title: 'Request cancelled',
        message: `Your request for ${request.pickup} to ${request.destination} was cancelled.`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        title: 'Unable to cancel request',
        message: extractReadableError(error),
      });
    }
  };

  const handleSaveProfile = async (updates: {
    fullname: string;
    institution: string;
    userType: UserRoleType;
  }) => {
    try {
      const nextProfile = await updateUserProfile(user, updates);
      onProfileChange(nextProfile);
      setFeedback({
        tone: 'success',
        title: 'Profile saved',
        message: 'Your RouteMate profile has been updated in Firestore.',
      });
    } catch (error) {
      throw new Error(extractReadableError(error));
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      const result = await resendCampusVerification(user);
      if (result.feedback) setFeedback(result.feedback);
    } finally {
      setResendingVerification(false);
    }
  };

  const handleRefreshVerification = async () => {
    setRefreshingVerification(true);
    try {
      const refreshed = await refreshCurrentUser();
      if (refreshed) {
        onUserRefreshed(refreshed);
        onProfileChange({
          ...profile,
          verified: refreshed.emailVerified,
        });
        setFeedback(
          refreshed.emailVerified
            ? {
                tone: 'success',
                title: 'Email verified',
                message: 'Your RouteMate campus email is now verified.',
              }
            : {
                tone: 'info',
                title: 'Still awaiting verification',
                message:
                  'Open the verification link in your inbox, then refresh again.',
              },
        );
      }
    } finally {
      setRefreshingVerification(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutCurrentUser();
    } finally {
      setSigningOut(false);
    }
  };

  const handleQuickSearch = (pickup: string, destination: string) => {
    setSearchSeed((prev) => ({
      pickup,
      destination,
      key: prev.key + 1,
    }));
    setSection('find-rides');
  };

  return (
    <DashboardLayout
      activeSection={section}
      onSelectSection={setSection}
      profile={profile}
      pendingIncomingCount={pendingIncomingCount}
      onOpenCreateRide={() => setRideModalState({ open: true, ride: null })}
      onSignOut={handleSignOut}
      signingOut={signingOut}
    >
      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`mb-6 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.5] ${
            feedback.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : feedback.tone === 'success'
                ? 'border-teal-200 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.tone === 'error' ? (
              <AlertCircle
                className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : feedback.tone === 'success' ? (
              <CheckCircle2
                className="h-4.5 w-4.5 text-teal-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <Info
                className="h-4.5 w-4.5 text-teal-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div>
              <p className="font-semibold">{feedback.title}</p>
              <p className="mt-0.5 opacity-90">{feedback.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {section === 'overview' && (
        <OverviewSection
          profile={profile}
          availableRides={availableRides}
          myRides={myRides}
          outgoingRequests={outgoingRequests}
          incomingRequests={incomingRequests}
          loading={isLoading}
          onQuickSearch={handleQuickSearch}
          onNavigate={setSection}
          onOpenCreateRide={() => setRideModalState({ open: true, ride: null })}
          onRequestSeat={(ride) => setRequestModalRide(ride)}
          onEditRide={(ride) => setRideModalState({ open: true, ride })}
          onCancelRide={(ride) => setRideToCancel(ride)}
          onResendVerification={handleResendVerification}
          onRefreshVerification={handleRefreshVerification}
          resendingVerification={resendingVerification}
          refreshingVerification={refreshingVerification}
        />
      )}

      {section === 'find-rides' && (
        <FindRidesSection
          key={searchSeed.key}
          rides={availableRides}
          currentUserId={uid}
          outgoingRequests={outgoingRequests}
          incomingRequests={incomingRequests}
          loading={!ridesLoaded}
          initialPickup={searchSeed.pickup}
          initialDestination={searchSeed.destination}
          onRequestSeat={(ride) => setRequestModalRide(ride)}
          onEditRide={(ride) => setRideModalState({ open: true, ride })}
          onCancelRide={(ride) => setRideToCancel(ride)}
          onViewRequests={() => setSection('requests')}
          onOpenCreateRide={() => setRideModalState({ open: true, ride: null })}
        />
      )}

      {section === 'my-rides' && (
        <MyRidesSection
          rides={myRides}
          currentUserId={uid}
          incomingRequests={incomingRequests}
          loading={!myRidesLoaded}
          onOpenCreateRide={() => setRideModalState({ open: true, ride: null })}
          onEditRide={(ride) => setRideModalState({ open: true, ride })}
          onCancelRide={(ride) => setRideToCancel(ride)}
          onViewRequests={() => setSection('requests')}
        />
      )}

      {section === 'requests' && (
        <RequestsSection
          incomingRequests={incomingRequests}
          outgoingRequests={outgoingRequests}
          loading={!incomingLoaded || !outgoingLoaded}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onCancelRequest={handleCancelRequest}
          onFindRides={() => setSection('find-rides')}
        />
      )}

      {section === 'profile' && (
        <ProfileSection
          profile={profile}
          onSaveProfile={handleSaveProfile}
          onResendVerification={handleResendVerification}
          onRefreshVerification={handleRefreshVerification}
          resendingVerification={resendingVerification}
          refreshingVerification={refreshingVerification}
        />
      )}

      {/* Create / Edit ride modal */}
      {rideModalState.open && (
        <RideFormModal
          ride={rideModalState.ride}
          onClose={() => setRideModalState({ open: false, ride: null })}
          onSubmit={handleSaveRide}
        />
      )}

      {/* Request seat modal */}
      {requestModalRide && (
        <RequestSeatModal
          ride={requestModalRide}
          onClose={() => setRequestModalRide(null)}
          onSubmit={handleCreateRequest}
        />
      )}

      {/* Confirm cancel ride modal (replaces window.confirm) */}
      {rideToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-ride-title"
          onClick={() => !cancellingRide && setRideToCancel(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="cancel-ride-title"
              className="text-lg font-bold text-navy-900"
            >
              Cancel this ride?
            </h2>
            <p className="mt-2 text-sm leading-[1.6] text-slate-600">
              Your trip from <span className="font-semibold text-navy-900">{rideToCancel.pickup}</span>{' '}
              to <span className="font-semibold text-navy-900">{rideToCancel.destination}</span>{' '}
              will be marked as cancelled and hidden from new seat requests.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={cancellingRide}
                onClick={() => setRideToCancel(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
              >
                Keep ride
              </button>
              <button
                type="button"
                disabled={cancellingRide}
                onClick={handleConfirmCancelRide}
                className="min-h-[40px] rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-65"
              >
                {cancellingRide ? 'Cancelling…' : 'Cancel ride'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
