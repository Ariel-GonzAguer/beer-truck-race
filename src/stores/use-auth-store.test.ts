import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("../lib/pb", () => ({
  pb: {
    authStore: {
      record: null as Record<string, unknown> | null,
      isValid: false,
      clear: vi.fn(),
    },
    collection: vi.fn(),
  },
  userSchema: {
    safeParse: vi.fn(() => ({
      success: true,
      data: { id: "u1", email: "a@b.c", name: "Ariel", created: "", updated: "" },
    })),
  },
}));

import { useAuthStore } from "./use-auth-store";

const pbMock = vi.mocked(await import("../lib/pb")).pb as unknown as {
  authStore: {
    record: Record<string, unknown> | null;
    isValid: boolean;
    clear: ReturnType<typeof vi.fn>;
  };
  collection: ReturnType<typeof vi.fn>;
};

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, loading: false, error: null });
    pbMock.authStore.record = null;
    pbMock.authStore.isValid = false;
    vi.clearAllMocks();
  });

  it("login ok sets the user", async () => {
    pbMock.collection.mockReturnValue({
      authWithPassword: vi.fn().mockResolvedValue({ token: "t", record: { id: "u1" } }),
    });
    pbMock.authStore.isValid = true;
    pbMock.authStore.record = { id: "u1", email: "a@b.c", name: "Ariel" };

    await useAuthStore.getState().login("a@b.c", "password123");

    expect(useAuthStore.getState().user?.id).toBe("u1");
    expect(useAuthStore.getState().error).toBeNull();
  });

  it("login failure sets an error and no user", async () => {
    pbMock.collection.mockReturnValue({
      authWithPassword: vi.fn().mockRejectedValue(new Error("400")),
    });

    await useAuthStore.getState().login("a@b.c", "wrong");

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().error).toMatch(/invalid/i);
  });

  it("logout clears the user and the authStore", () => {
    useAuthStore.setState({
      user: {
        id: "u1",
        email: "a@b.c",
        name: "Ariel",
        vehicleId: "truck",
        created: "",
        updated: "",
      },
    });

    useAuthStore.getState().logout();

    expect(useAuthStore.getState().user).toBeNull();
    expect(pbMock.authStore.clear).toHaveBeenCalled();
  });

  it("register failure surfaces an error", async () => {
    pbMock.collection.mockReturnValue({
      create: vi.fn().mockRejectedValue(new Error("400")),
    });

    await useAuthStore.getState().register("a@b.c", "password123", "Ariel");

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().error).toMatch(/could not create/i);
  });
});
