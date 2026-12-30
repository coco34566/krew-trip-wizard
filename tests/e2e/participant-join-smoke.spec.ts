import { expect, test } from "@playwright/test";
import { handleNormalUserUi, installDiagnostics, signIn, userClick } from "./helpers";
import { deleteDisposableTrip, disposableTripName } from "./test-lifecycle";

test.describe("KREW isolated organizer and participant journey", () => {
  let createdTripId: string | undefined;
  let createdTripName: string | undefined;

  test.afterEach(async ({ page }, testInfo) => {
    await deleteDisposableTrip(page, createdTripId, createdTripName, testInfo);
    createdTripId = undefined;
    createdTripName = undefined;
  });

  test("organizer creates a trip and a second account joins from the invitation", async ({ page, browser }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-safari", "Multi-account smoke runs once on mobile Safari.");

    const participantEmail = process.env.KREW_E2E_PARTICIPANT_EMAIL;
    const password = process.env.KREW_E2E_PASSWORD;
    expect(participantEmail, "KREW_E2E_PARTICIPANT_EMAIL must be configured").toBeTruthy();
    expect(password, "KREW_E2E_PASSWORD must be configured").toBeTruthy();

    const assertOrganizerDiagnostics = installDiagnostics(page, testInfo);
    await page.addInitScript(() => {
      (window as any).__krewCopiedInvite = "";
      const original = navigator.clipboard?.writeText?.bind(navigator.clipboard);
      if (navigator.clipboard) {
        navigator.clipboard.writeText = async (value: string) => {
          (window as any).__krewCopiedInvite = value;
          if (original) {
            try { await original(value); } catch { /* clipboard capture is sufficient */ }
          }
        };
      }
    });

    await signIn(page);
    await page.goto("/trips/new");
    await handleNormalUserUi(page);

    const tripName = disposableTripName("KREW");
    createdTripName = tripName;
    await page.locator("#name").fill(tripName);
    await page.locator("#orga").fill("QA");
    await userClick(page, page.getByRole("button", { name: /25-35 ans/ }), "choose organizer age range");
    await page.locator("#n").fill("2");
    await page.locator("#durationDays").fill("3");

    await Promise.all([
      page.waitForURL(/\/trips\/[^/]+\/invite/, { timeout: 30_000 }),
      userClick(page, page.getByRole("button", { name: /Créer et inviter la Krew/ }), "create trip"),
    ]);
    const tripId = page.url().match(/\/trips\/([^/]+)\/invite/)?.[1];
    expect(tripId, "Created trip id should be present in the invitation URL").toBeTruthy();
    createdTripId = tripId;

    const copyInvite = page.getByRole("button", { name: "Copier le lien d’invitation", exact: true });
    await expect(copyInvite).toBeEnabled({ timeout: 30_000 });
    await userClick(page, copyInvite, "copy invitation link");
    const inviteUrl = await page.evaluate(() => (window as any).__krewCopiedInvite as string);
    expect(inviteUrl).toContain(`/join/${tripId}?token=`);
    const parsedInvite = new URL(inviteUrl);
    const invitePath = parsedInvite.pathname + parsedInvite.search;

    const participantContext = await browser.newContext({
      ...testInfo.project.use,
      baseURL: process.env.KREW_E2E_BASE_URL ?? "http://127.0.0.1:3000",
    } as any);
    try {
      const participantPage = await participantContext.newPage();
      const assertParticipantDiagnostics = installDiagnostics(participantPage, testInfo);
      await participantPage.goto(`/auth?next=${encodeURIComponent(invitePath)}`);
      await handleNormalUserUi(participantPage);
      await participantPage.locator("#email").fill(participantEmail!);
      await participantPage.locator("#password").fill(password!);
      await userClick(
        participantPage,
        participantPage.getByRole("button", { name: "Se connecter", exact: true }),
        "participant sign in",
      );
      await participantPage.waitForURL(new RegExp(`/join/${tripId}(?:\\?|$)`), { timeout: 30_000 });
      await handleNormalUserUi(participantPage);

      await participantPage.locator("#join-firstname").fill("QA Participant");
      await userClick(
        participantPage,
        participantPage.getByRole("button", { name: "Rejoindre le voyage", exact: true }),
        "join invited trip",
      );
      await participantPage.waitForURL(
        new RegExp(`/trips/${tripId}/(?:availability|questionnaire)`),
        { timeout: 30_000 },
      );

      await participantPage.goto(`/trips/${tripId}/questionnaire`);
      const availability = participantPage.getByRole("heading", { name: "Tes disponibilités", exact: true });
      const preferences = participantPage.getByRole("heading", { name: "Préférences", exact: true });
      await expect(availability.or(preferences).first()).toBeVisible({ timeout: 30_000 });
      await participantPage.reload();
      await expect(participantPage).toHaveURL(new RegExp(`/trips/${tripId}/questionnaire`));
      await expect(availability.or(preferences).first()).toBeVisible({ timeout: 30_000 });
      await assertParticipantDiagnostics();
    } finally {
      await participantContext.close();
    }

    await page.goto("/dashboard");
    await expect(page.getByText(tripName, { exact: false })).toBeVisible();
    await testInfo.attach("multi-account-trip", {
      body: Buffer.from(JSON.stringify({ tripId, tripName, participantEmail }, null, 2)),
      contentType: "application/json",
    });
    await assertOrganizerDiagnostics();
  });
});
