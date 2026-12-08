import { PlusCircle, Sparkles } from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import { useAuth } from '../../context/AuthContext';
import { resolveAssetUrl } from '../../api/axios';

export default function DashboardPage() {
  const { organization } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {organization?.logoUrl ? (
              <img
                src={resolveAssetUrl(organization.logoUrl)}
                alt={organization.name}
                className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                {organization?.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Welcome, {organization?.name}
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                {organization?.description || 'Your organization workspace is ready.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled
            title="Event creation arrives in Phase 2"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white opacity-75"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create Event (Phase 2)</span>
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-blue-600" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">
            Phase 1 Authentication Complete
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Your organization session is protected with HTTP-only JWT cookies and server-side
            ownership isolation. Phase 2 will add live stats, event creation, and ticket
            categories here.
          </p>
        </div>
      </main>
    </div>
  );
}
