import { describe, expect, it } from "vitest";
import { isTripHubStepAvailable } from "@/lib/krew/trip-hub-step-availability";

const baseState = {
  datesReady: false,
  profileReady: false,
  profileDone: false,
  profileLegacyBypass: false,
  destinationDone: false,
};

describe("Trip Hub journey step availability", () => {
  it.each(["availability", "preferences", "star", "dates"])("%s is always available", (step) => {
    expect(isTripHubStepAvailable(step, baseState)).toBe(true);
  });

  it("keeps the profile step blocked until dates are ready", () => {
    expect(isTripHubStepAvailable("profile", { ...baseState, profileReady: true })).toBe(false);
  });

  it("keeps the profile step blocked until profile questionnaires are ready", () => {
    expect(isTripHubStepAvailable("profile", { ...baseState, datesReady: true })).toBe(false);
  });

  it("makes the profile step available when dates and questionnaires are ready", () => {
    expect(isTripHubStepAvailable("profile", { ...baseState, datesReady: true, profileReady: true })).toBe(true);
  });

  it("blocks destination until the profile is validated or the explicit legacy bypass applies", () => {
    expect(isTripHubStepAvailable("destination", { ...baseState, datesReady: true })).toBe(false);
    expect(isTripHubStepAvailable("destination", {
      ...baseState, datesReady: true, profileLegacyBypass: true,
    })).toBe(true);
  });

  it("allows destination after profile validation", () => {
    expect(isTripHubStepAvailable("destination", { ...baseState, datesReady: true, profileDone: true })).toBe(true);
  });

  it.each(["accommodation", "transport", "planning", "tasks", "packing"])(
    "%s remains blocked until a destination is selected",
    (step) => {
      expect(isTripHubStepAvailable(step, baseState)).toBe(false);
      expect(isTripHubStepAvailable(step, { ...baseState, destinationDone: true })).toBe(true);
    },
  );

  it("rejects unknown journey steps", () => {
    expect(isTripHubStepAvailable("unknown", { ...baseState, destinationDone: true })).toBe(false);
  });
});
