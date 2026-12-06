import { findJobByIdForUser } from "@/lib/jobs/store";
import { getSessionUser } from "@/lib/session/index";

// Page title only (WCAG 2.4.2): the sample name, for the owner alone.
export async function generateMetadata({ params }) {
  const { id } = await params;
  const user = await getSessionUser();
  const job = user ? await findJobByIdForUser(id, user.id) : null;
  const name = job?.originalFilename ? `${job.originalFilename} · Report` : "Report";
  return { title: { absolute: `${name} · PEEK-A-BOO` } };
}

export default function Layout({ children }) {
  return children;
}
