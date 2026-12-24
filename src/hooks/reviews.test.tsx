import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProvider, useAppContext } from "./useAppContext";
import type { ServiceRequest } from "../types";

vi.mock("../services/firebase", () => ({ db: null, isFirebaseConfigured: false }));
vi.mock("./useAuth", () => ({ useAuth: () => ({ user: { uid: "alex" } }) }));

const review = {
  userId: "alex",
  userName: "Alex",
  providerId: "electrician",
  rating: 5,
  comment: "Great job",
};

const job: ServiceRequest = {
  id: "job",
  userId: review.userId,
  providerId: review.providerId,
  status: "completed",
  categoryId: "electrical",
  description: "Replace a light",
  address: "123 Main St",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Provider reviews", () => {
  beforeEach(() => localStorage.removeItem("servicecall_marketplace_requests"));

  it.each([
    ["no jobs", []],
    ["another customer", [{ ...job, userId: "sam" }]],
    ["another provider", [{ ...job, providerId: "plumber" }]],
    ["awaiting confirmation", [{ ...job, status: "awaiting_customer" }]],
    ["a cancelled job", [{ ...job, status: "cancelled" }]],
  ] as const)("rejects a review with %s", (_, requests) => {
    localStorage.setItem("servicecall_marketplace_requests", JSON.stringify(requests));
    const { result } = renderHook(useAppContext, { wrapper: AppProvider });
    act(() => result.current.addReview(review));
    expect(result.current.reviews).toHaveLength(0);
  });

  it("checks the signed-in customer and current job status on creation and edit", async () => {
    const { result } = renderHook(useAppContext, { wrapper: AppProvider });
    await act(async () => {
      await result.current.addRequest(job);
    });
    act(() => result.current.addReview({ ...review, userId: "sam" }));
    expect(result.current.reviews).toHaveLength(0);
    act(() => result.current.addReview(review));
    const { id } = result.current.reviews[0];
    act(() => result.current.updateReview(id, { rating: 4, comment: "Good" }));
    expect(result.current.reviews[0].rating).toBe(4);

    await act(async () => result.current.updateRequest(job.id, { status: "in_progress" }));
    act(() => result.current.updateReview(id, { rating: 1, comment: "Changed" }));
    expect(result.current.reviews[0].rating).toBe(4);
  });
});
