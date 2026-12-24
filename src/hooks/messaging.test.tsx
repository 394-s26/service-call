import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppProvider, useAppContext } from "./useAppContext";
import type { ServiceProvider } from "../types";

vi.mock("../services/firebase", () => ({ db: null, isFirebaseConfigured: false }));

const provider: ServiceProvider = {
  id: "plumbing",
  ownerUid: "owner",
  name: "ABC Plumbing",
  category: "plumbing",
  rating: 0,
  reviewCount: 0,
  inspectionFee: 0,
  available: true,
  location: "Chicago",
  distanceMiles: 1,
  imageUrl: "",
  specialties: [],
};

describe("Business messaging", () => {
  it("does not create a conversation with the customer's own business", () => {
    const { result } = renderHook(useAppContext, { wrapper: AppProvider });
    act(() => {
      result.current.getOrCreateConversation("owner", provider);
    });
    expect(result.current.conversations).toHaveLength(0);
  });

  it("lets a customer message another business but stops self-messages if ownership changes", () => {
    const { result } = renderHook(useAppContext, { wrapper: AppProvider });
    act(() => {
      result.current.addProvider(provider);
      result.current.getOrCreateConversation("customer", provider);
    });
    const { id } = result.current.conversations[0];
    act(() => result.current.sendMessage(id, "customer", "Alex", "Hello"));
    expect(result.current.messages[id]).toHaveLength(1);

    act(() => result.current.updateProvider(provider.id, { ownerUid: "customer" }));
    act(() => result.current.sendMessage(id, "customer", "Alex", "Still there?"));
    expect(result.current.messages[id]).toHaveLength(1);
    expect(result.current.conversations[0].lastMessage).toBe("Hello");
  });
});
