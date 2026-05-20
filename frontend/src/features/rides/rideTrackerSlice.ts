import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface RideLocation {
  lat: number | null;
  lng: number | null;
}

interface RideTrackerState {
  rideId: string | null;
  status: string | null;
  location: RideLocation;
}

const initialState: RideTrackerState = {
  rideId: null,
  status: null,
  location: { lat: null, lng: null },
};

const rideTrackerSlice = createSlice({
  name: 'rideTracker',
  initialState,
  reducers: {
    setRide(state, action: PayloadAction<{ rideId: string; status: string }>) {
      state.rideId = action.payload.rideId;
      state.status = action.payload.status;
    },
    updateRideStatus(state, action: PayloadAction<string>) {
      state.status = action.payload;
    },
    updateRideLocation(state, action: PayloadAction<RideLocation>) {
      state.location = action.payload;
    },
    clearRide(state) {
      state.rideId = null;
      state.status = null;
      state.location = { lat: null, lng: null };
    },
  },
});

export const { setRide, updateRideStatus, updateRideLocation, clearRide } = rideTrackerSlice.actions;
export default rideTrackerSlice.reducer;
