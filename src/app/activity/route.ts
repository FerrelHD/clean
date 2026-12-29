import saved from "@/data/activity.json";
import { site } from "@/data/site";
import { recent } from "@/lib/activity";

// Asked for once a day at most, however many people visit.
export const dynamic = "force-static";
export const revalidate = 86400;

/** GitHub only gives these numbers out with a key. This service reads them off the public profile. */
const source = `https://github-contributions-api.jogruber.de/v4/${site.github.split("/").pop()}?y=last`;

export async function GET() {
  try {
    const res = await fetch(source, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`The contributions answered with ${res.status}`);
    return Response.json(recent((await res.json()).contributions));
  } catch (error) {
    // A build must not fail over this. Later on, an error makes Next.js keep the last good answer.
    if (process.env.NEXT_PHASE === "phase-production-build") return Response.json(saved);
    throw error;
  }
}
