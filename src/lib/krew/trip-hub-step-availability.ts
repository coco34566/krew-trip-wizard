export type TripHubStepAvailabilityState = {
  datesReady: boolean;
  profileReady: boolean;
  profileDone: boolean;
  profileLegacyBypass: boolean;
  destinationDone: boolean;
};

export function isTripHubStepAvailable(id: string, state: TripHubStepAvailabilityState): boolean {
  if (id === "availability" || id === "preferences" || id === "star") return true;
  if (id === "dates") return true;
  if (id === "profile") return state.datesReady && state.profileReady;
  if (id === "destination") return state.datesReady && (state.profileDone || state.profileLegacyBypass);
  if (id === "accommodation" || id === "transport") return state.destinationDone;
  if (id === "planning" || id === "tasks" || id === "packing") return state.destinationDone;
  return false;
}
