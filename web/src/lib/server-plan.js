import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/server-auth";
import { planSummary } from "@/lib/plans";

/** The signed-in user's plan, or null when nobody is signed in. Never throws on a page render. */
export async function getCurrentPlan() {
  try {
    const session = await getSessionUser();
    if (!session) return null;
    const user = await (await getDatabase()).collection("users").findOne(
      { _id: new ObjectId(session.id) },
      { projection: { plan: 1 } },
    );
    return user ? planSummary(user.plan) : null;
  } catch {
    return null;
  }
}
