import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { makeRouter } from "../src/router";
import App from "../src/App.vue";
import { setAuthToken } from "../src/api/http";
import { useAuthStore } from "../src/stores/auth";
import { apiError, dara, mockFetch, sampleEvents } from "./helpers";

const gitWorkshop = sampleEvents[1]!; // id 2, 30 seats, 27 booked

beforeEach(() => {
  localStorage.clear();
  setAuthToken(null);
});

async function openEvent(routes: Record<string, unknown>, { loggedIn = false } = {}) {
  const calls = mockFetch({ "POST /auth/login": { accessToken: "t0k3n", user: dara }, ...routes });
  const pinia = createPinia();
  setActivePinia(pinia);
  if (loggedIn) await useAuthStore().login({ email: dara.email, password: "student-pass" });
  const router = makeRouter(createMemoryHistory());
  router.push(`/events/${gitWorkshop.id}`);
  await router.isReady();
  const w = mount(App, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return { w, router, calls };
}

describe("EventDetailPage", () => {
  it("logged out: shows the seats left and a login link that comes back here", async () => {
    const { w } = await openEvent({ "GET /events/2": gitWorkshop });
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(w.text()).toContain("3 seats left.");
    const link = w.find("article a");
    expect(link.text()).toBe("Log in to book");
    expect(link.attributes("href")).toBe("/login?redirect=/events/2");
    expect(w.find("form").exists()).toBe(false);
  });

  // B1: component tests
  it("a full event shows no form, even when logged in", async () => {
    const fullEvent = { ...gitWorkshop, capacity: 30, booked: 30 };
    const { w } = await openEvent({ "GET /events/2": fullEvent }, { loggedIn: true });
    expect(w.text()).toContain("This event is full.");
    expect(w.find("form").exists()).toBe(false);
  });

  it("booking sends only the seats, then shows My bookings", async () => {
    let bookedSeats = 27;
    const { w, router, calls } = await openEvent(
      {
        "GET /events": sampleEvents,
        "GET /events/2": () => ({ ...gitWorkshop, booked: bookedSeats }),
        "GET /bookings": [],
        "POST /events/2/bookings": (body: { seats: number }) => {
          bookedSeats += body.seats;
          return { id: 101, seats: body.seats, eventId: 2, userId: dara.id, createdAt: "2026-10-02T00:00:00.000Z" };
        },
      },
      { loggedIn: true },
    );

    await w.find('input[name="seats"]').setValue(2);
    await w.find("form").trigger("submit");
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe("my-bookings"));
    await flushPromises();

    const bookingCall = calls.find((c) => c.method === "POST" && c.path === "/events/2/bookings");
    expect(bookingCall).toBeDefined();
    expect(bookingCall!.body).toEqual({ seats: 2 });
    expect(w.text()).toContain("My bookings");
  });

  it("shows the API's message when the booking is refused (409), and stays on the page", async () => {
    const { w, router } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": apiError(409, "You already booked this event"),
      },
      { loggedIn: true },
    );

    await w.find('input[name="seats"]').setValue(1);
    await w.find("form").trigger("submit");
    await flushPromises();

    expect(w.find("[role=alert]").text()).toContain("You already booked this event");
    expect(router.currentRoute.value.path).toBe("/events/2");
  });

  it("a missing event shows the error with a retry button", async () => {
    const routes: Record<string, unknown> = {
      "GET /events/2": apiError(404, "Event 2 not found"),
    };
    const { w, calls } = await openEvent(routes);

    expect(w.find("[role=alert]").text()).toContain("Event 2 not found");
    const retryBtn = w.find("[role=alert] button");
    expect(retryBtn.exists()).toBe(true);

    routes["GET /events/2"] = { ...gitWorkshop };
    await retryBtn.trigger("click");
    await flushPromises();

    const getEventCalls = calls.filter((c) => c.method === "GET" && c.path === "/events/2");
    expect(getEventCalls).toHaveLength(2);
    expect(w.find("[role=alert]").exists()).toBe(true);
  });
});