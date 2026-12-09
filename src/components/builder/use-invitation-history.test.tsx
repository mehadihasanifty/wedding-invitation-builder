import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { emptyInvitationDraft, type InvitationDraftData } from "@/components/builder/invitation-schema";
import { useInvitationHistory } from "@/components/builder/use-invitation-history";

describe("useInvitationHistory", () => {
  it("undoes and redoes form data snapshots", () => {
    const initial = structuredClone(emptyInvitationDraft);
    const changed: InvitationDraftData = { ...initial, bride: { ...initial.bride, firstName: "Avery" } };
    const applySnapshot = vi.fn<(snapshot: InvitationDraftData) => void>();
    const { result, rerender } = renderHook(({ data }) => useInvitationHistory(data, applySnapshot), { initialProps: { data: initial } });

    act(() => rerender({ data: changed }));
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(applySnapshot).toHaveBeenLastCalledWith(initial);
    expect(result.current.canRedo).toBe(true);

    act(() => result.current.redo());
    expect(applySnapshot).toHaveBeenLastCalledWith(changed);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });
});
