import { Link } from "react-router";
import WorkspaceState from "../components/ui/WorkspaceState";

export default function NotFoundPage() {
  return (
    <WorkspaceState
      kind="notFound"
      title="Page not found"
      message="This address does not match a page in the tenant workspace."
      action={
        <Link
          to="/"
          className="inline-flex rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800"
        >
          Return to overview
        </Link>
      }
    />
  );
}
