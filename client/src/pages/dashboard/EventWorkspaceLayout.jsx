import { useEffect, useState } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import EventWorkspaceHeader from '../../components/dashboard/EventWorkspaceHeader';
import api from '../../api/axios';

export default function EventWorkspaceLayout() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    async function loadWorkspace() {
      try {
        const res = await api.get(`/events/${id}`);
        if (!active) return;
        setEvent(res.data.event);
        setTicketCategories(res.data.ticketCategories || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load event workspace.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadWorkspace();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : !event ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error || 'Event not found.'}
          </div>
        ) : (
          <>
            <EventWorkspaceHeader event={event} onEventUpdated={setEvent} />
            <Outlet
              context={{
                event,
                setEvent,
                ticketCategories,
                setTicketCategories,
              }}
            />
          </>
        )}
      </main>
    </div>
  );
}
