export interface BucketableTask {
  id: string;
  title: string;
  urgency: number | null;
  importance: number | null;
}

export interface Matrix<T> {
  doNow: T[];
  schedule: T[];
  delegate: T[];
  eliminate: T[];
  unsorted: T[];
}

/**
 * Sorts tasks into Eisenhower quadrants. Pulled out of the API route so it
 * can be unit tested directly — the route just calls this and serializes.
 */
export function bucketByEisenhower<T extends BucketableTask>(tasks: T[]): Matrix<T> {
  return {
    doNow: tasks.filter((t) => t.urgency === 2 && t.importance === 2),
    schedule: tasks.filter((t) => t.urgency === 1 && t.importance === 2),
    delegate: tasks.filter((t) => t.urgency === 2 && t.importance === 1),
    eliminate: tasks.filter((t) => t.urgency === 1 && t.importance === 1),
    unsorted: tasks.filter((t) => t.urgency == null || t.importance == null),
  };
}
