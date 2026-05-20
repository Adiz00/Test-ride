import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { updateRideLocation, updateRideStatus } from '../rides/rideTrackerSlice';

interface RideTrackerProps {
  rideId?: string;
}

export default function RideTracker({ rideId }: RideTrackerProps) {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const rideState = useAppSelector((state) => state.rideTracker);
  const activeRideId = rideId || rideState.rideId;

  useEffect(() => {
    if (!accessToken || !activeRideId) {
      return;
    }

    const socket: Socket = io('http://localhost:4000', {
      auth: {
        authorization: `Bearer ${accessToken}`,
      },
      transports: ['websocket'],
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection failed:', error.message);
    });

    socket.on('ride:statusUpdate', (payload: { rideId: string; status: string }) => {
      if (payload.rideId === activeRideId) {
        dispatch(updateRideStatus(payload.status));
      }
    });

    socket.on('ride:locationUpdate', (payload: { rideId: string; lat: number; lng: number }) => {
      if (payload.rideId === activeRideId) {
        dispatch(updateRideLocation({ lat: payload.lat, lng: payload.lng }));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, activeRideId, dispatch]);

  if (!activeRideId) {
    return (
      <div className="page-shell">
        <div className="empty-state">No active ride available to track.</div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="tracker-card">
        <h2>Ride Tracking</h2>
        {rideState.status === 'requested' && <div className="status-banner status-pending">Waiting for driver...</div>}
        {rideState.status === 'in-progress' && <div className="status-banner status-active">Ride in progress</div>}
        {rideState.status === 'completed' && <div className="status-banner status-completed">Ride completed ✓</div>}
        {rideState.status === 'cancelled' && <div className="status-banner status-cancelled">Ride cancelled</div>}
        <div className="tracker-detail">
          <strong>Ride ID</strong>
          <span>{activeRideId}</span>
        </div>
        <div className="tracker-detail">
          <strong>Status</strong>
          <span>{rideState.status ?? 'pending'}</span>
        </div>
        <div className="tracker-detail">
          <strong>Latitude</strong>
          <span>{rideState.location.lat ?? 'N/A'}</span>
        </div>
        <div className="tracker-detail">
          <strong>Longitude</strong>
          <span>{rideState.location.lng ?? 'N/A'}</span>
        </div>
      </div>
    </div>
  );
}
