import { describe, it, expect } from "vitest";
import { bucketByEisenhower } from "@/lib/matrix";

const task = (id: string, urgency: number | null, importance: number | null) => ({
  id,
  title: id,
  urgency,
  importance,
});

describe("bucketByEisenhower", () => {
  it("puts urgent+important tasks in doNow", () => {
    const result = bucketByEisenhower([task("a", 2, 2)]);
    expect(result.doNow.map((t) => t.id)).toEqual(["a"]);
  });

  it("puts important-but-not-urgent tasks in schedule", () => {
    const result = bucketByEisenhower([task("a", 1, 2)]);
    expect(result.schedule.map((t) => t.id)).toEqual(["a"]);
  });

  it("puts urgent-but-not-important tasks in delegate", () => {
    const result = bucketByEisenhower([task("a", 2, 1)]);
    expect(result.delegate.map((t) => t.id)).toEqual(["a"]);
  });

  it("puts neither urgent nor important tasks in eliminate", () => {
    const result = bucketByEisenhower([task("a", 1, 1)]);
    expect(result.eliminate.map((t) => t.id)).toEqual(["a"]);
  });

  it("puts tasks missing either field in unsorted, not eliminate", () => {
    const result = bucketByEisenhower([task("a", null, 2), task("b", 1, null)]);
    expect(result.unsorted.map((t) => t.id).sort()).toEqual(["a", "b"]);
    expect(result.eliminate).toHaveLength(0);
    expect(result.schedule).toHaveLength(0);
  });

  it("never drops or duplicates a task across quadrants", () => {
    const tasks = [
      task("a", 2, 2),
      task("b", 1, 2),
      task("c", 2, 1),
      task("d", 1, 1),
      task("e", null, null),
    ];
    const result = bucketByEisenhower(tasks);
    const allIds = [
      ...result.doNow,
      ...result.schedule,
      ...result.delegate,
      ...result.eliminate,
      ...result.unsorted,
    ].map((t) => t.id);
    expect(allIds.sort()).toEqual(["a", "b", "c", "d", "e"]);
  });
});
