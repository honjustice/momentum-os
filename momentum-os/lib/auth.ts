import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

/**
 * Resolves the Clerk session to a Momentum OS user row, creating one on
 * first sight. Throws if there's no session — callers should let this
 * bubble up to a 401, not swallow it.
 */
export async function requireUser() {
  const { userId: clerkId, sessionClaims } = await auth();
  if (!clerkId) {
    throw new AuthError("Not signed in");
  }

  const email = (sessionClaims?.email as string) ?? `${clerkId}@placeholder.local`;

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email },
  });

  return user;
}

export class AuthError extends Error {}
