import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import EventManagePage from '../pages/dashboard/EventManagePage';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

const managePayload = {
  event: {
    _id: 'ev1',
    title: 'TechFest 2027',
    slug: 'techfest-2027',
    status: 'published',
    eventDate: '2027-03-01T00:00:00.000Z',
    startTime: '10:00',
    endTime: '17:00',
    formSchema: [
      { id: 'f-name', label: 'Full Name', type: 'short_text' },
      { id: 'f-college', label: 'College', type: 'short_text' },
    ],
  },
  stats: {
    totalRegistrations: 5,
    remainingSeats: 95,
    maxCapacity: 100,
    categories: [
      {
        _id: 'cat1',
        name: 'Student Pass',
        quantity: 100,
        bookedCount: 5,
        remainingSeats: 95,
      },
    ],
  },
};

const regsPayload = {
  registrations: [
    {
      _id: 'r1',
      registrationCode: 'REG-A1B2C3',
      participantName: 'Rahul Sharma',
      participantEmail: 'rahul@example.com',
      participantPhone: '+91 9876543210',
      ticketCategoryName: 'Student Pass',
      createdAt: '2027-02-01T10:00:00.000Z',
      responses: { 'f-name': 'Rahul Sharma', 'f-college': 'DTU Delhi' },
    },
  ],
  total: 1,
};

describe('Phase 6 Event Management Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-csv');
    window.URL.revokeObjectURL = vi.fn();

    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return { data: { organization: { _id: 'org1', name: 'CodeSpark', email: 'a@b.com' } } };
      }
      if (url === '/events/ev1/manage') {
        return { data: managePayload };
      }
      if (url === '/events/ev1/registrations') {
        return { data: regsPayload };
      }
      if (url === '/events/ev1/registrations/export') {
        return { data: 'Registration ID,Participant Name\r\nREG-A1B2C3,Rahul Sharma' };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
  });

  it('displays event stats, participant list, detail modal, and triggers CSV export', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/events/ev1/manage']}>
          <Routes>
            <Route path="/dashboard/events/:id/manage" element={<EventManagePage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Rahul Sharma').length).toBeGreaterThan(0);
    });

    expect(screen.getByText('Total Registrations')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();

    // Open Participant Detail Modal
    fireEvent.click(screen.getAllByRole('button', { name: /view/i })[0]);
    expect(screen.getByText('Submitted Form Responses')).toBeInTheDocument();
    expect(screen.getByText('DTU Delhi')).toBeInTheDocument();

    // Export CSV
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/events/ev1/registrations/export',
        expect.objectContaining({ responseType: 'blob' })
      );
    });
  });
});
