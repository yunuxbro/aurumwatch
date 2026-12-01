import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { apiError, getSessionUser, httpError } from "@/lib/server-auth";
import { planSummary, startTrial } from "@/lib/plans";

async function loadUser() {
  const session = await getSessionUser();
  if (!session) throw httpError("Sign in to manage your plan.", 401);
  const users = (await getDatabase()).collection("users");
  const _id = new ObjectId(session.id);
  const user = await users.findOne({ _id }, { projection: { plan: 1 } });
  if (!user) throw httpError("Account not found.", 401);
  return { users, _id, user };
}

export async function GET() {
  try {
    const { user } = await loadUser();
    return Response.json({ plan: planSummary(user.plan) });
  } catch (error) {
    return apiError(error, "Could not load your plan.");
  }
}

/** Start the one-time 14-day Pro trial. Paid upgrades are applied by the payment provider's webhook. */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body.action !== "trial") throw httpError("Unknown plan action.", 400);
    const { users, _id, user } = await loadUser();
    const plan = startTrial(user.plan);
    // Only write when the trial is still unused, so two quick clicks cannot start it twice.
    const result = await users.updateOne({ _id, "plan.trial_used": { $ne: true } }, { $set: { plan } });
    if (!result.modifiedCount) throw httpError("The free trial has already been used on this account.", 409);
    return Response.json({ plan: planSummary(plan) });
  } catch (error) {
    return apiError(error, "Could not start the free trial.");
  }
}
