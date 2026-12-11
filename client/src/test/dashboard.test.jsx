import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import DashboardPage from '../pages/dashboard/DashboardPage';
import CreateEventPage from '../pages/dashboard/CreateEventPage';
import EventEditPage from '../pages/dashboard/EventEditPage';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

describe('Phase 2 Dashboard & Create Event UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return {
          data: {
            organization: {
              _id: 'org1',
              name: 'CodeSpark Club',
              email: 'team@codespark.in',
              phone: '9876543210',
              description: 'Tech community',
            },
          },
        };
      }
      if (url === '/dashboard') {
        return {
          data: {
            stats: { totalEvents: 2, activeEvents: 1, totalRegistrations: 15 },
            upcomingEvents: [
              {
                _id: 'ev1',
                title: 'TechFest 2027',
                category: 'Technology',
                status: 'published',
                eventDate: new Date(Date.now() + 86400000).toISOString(),
                startTime: '10:00',
                endTime: '17:00',
                mode: 'offline',
                venue: 'Auditorium A',
                maxCapacity: 200,
                registrationCount: 15,
                ticketCategoryCount: 2,
              },
            ],
            pastEvents: [],
            recentRegistrations: [
              {
                _id: 'reg1',
                participantName: 'Rahul Sharma',
                participantEmail: 'rahul@example.com',
                eventTitle: 'TechFest 2027',
                ticketCategoryName: 'Student Pass',
                createdAt: new Date().toISOString(),
              },
            ],
          },
        };
      }
      throw new Error('Unhandled route');
    });
  });

  it('renders live stats, upcoming events, and recent registrations on Dashboard', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('TechFest 2027')).toBeInTheDocument();
    });

    expect(screen.getByText('Total Events Created')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('Rahul Sharma')).toBeInTheDocument();
  });

  it('renders Create Event step 1 wizard and shows all required field errors on Next', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <CreateEventPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create new event/i })).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/event name/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /next step/i }));

    expect(screen.getByText('Event name is required.')).toBeInTheDocument();
    expect(screen.getByText('Event description is required.')).toBeInTheDocument();
    expect(screen.getByText('Venue or location is required.')).toBeInTheDocument();
  });

  it('locks schedule, venue, organizer, and media fields when event is published', async () => {
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return { data: { organization: { _id: 'org1', name: 'CodeSpark', email: 'a@b.com' } } };
      }
      if (url === '/events/ev1') {
        return {
          data: {
            event: {
              _id: 'ev1',
              title: 'TechFest',
              description: 'Tech Festival',
              category: 'Technology',
              slug: 'techfest',
              status: 'published',
              eventDate: '2026-12-15T00:00:00.000Z',
              startTime: '10:00',
              endTime: '17:00',
              mode: 'offline',
              venue: 'Noida',
              organizerName: 'CodeClub',
              contactEmail: 'gravindra.dev@gmail.com',
              maxCapacity: 200,
            },
            ticketCategories: [{ _id: 'c1', name: 'General', quantity: 200, bookedCount: 0 }],
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/events/ev1/edit']}>
          <Routes>
            <Route path="/dashboard/events/:id/edit" element={<EventEditPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/unpublish to draft to edit them/i)).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/^date$/i)).toBeDisabled();
    expect(screen.getByLabelText(/venue \/ link/i)).toBeDisabled();
    expect(screen.getByLabelText(/organizer name/i)).toBeDisabled();
    expect(screen.getByLabelText(/contact email/i)).toBeDisabled();
  });
});
