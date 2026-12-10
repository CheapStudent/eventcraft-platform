import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import EventWorkspaceLayout from '../pages/dashboard/EventWorkspaceLayout';
import EventEditPage from '../pages/dashboard/EventEditPage';
import LandingBuilderPage from '../pages/dashboard/LandingBuilderPage';
import FormBuilderPage from '../pages/dashboard/FormBuilderPage';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

const mockEvent = {
  _id: 'ev1',
  title: 'TechFest 2027',
  description: 'Annual developer summit',
  category: 'Technology',
  slug: 'techfest-2027',
  status: 'draft',
  eventDate: '2027-02-15T00:00:00.000Z',
  startTime: '10:00',
  endTime: '17:00',
  mode: 'offline',
  venue: 'Main Auditorium',
  organizerName: 'CodeSpark',
  contactEmail: 'team@codespark.in',
  maxCapacity: 100,
  landingConfig: {
    templateId: 'modern',
    theme: { primaryColor: '#2563eb', accentColor: '#0f172a', fontFamily: 'Inter' },
    hero: { heading: 'TechFest 2027', subheading: 'Join us', bannerUrl: '', highlights: [] },
    sections: [],
  },
  formSchema: [
    { id: 'f1', label: 'Full Name', type: 'short_text', required: true, options: [] },
  ],
};

describe('EventWorkspaceLayout nested tab switching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return { data: { organization: { _id: 'org1', name: 'CodeSpark', email: 'a@b.com' } } };
      }
      if (url === '/events/ev1') {
        return {
          data: {
            event: mockEvent,
            ticketCategories: [{ _id: 'c1', name: 'General', quantity: 100, bookedCount: 0 }],
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
  });

  it('keeps header mounted and switches inner tab content without re-fetching /events/ev1', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/events/ev1/edit']}>
          <Routes>
            <Route path="/dashboard/events/:id" element={<EventWorkspaceLayout />}>
              <Route path="edit" element={<EventEditPage />} />
              <Route path="landing-builder" element={<LandingBuilderPage />} />
              <Route path="form-builder" element={<FormBuilderPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Event Details & Media')).toBeInTheDocument();
    });

    const eventFetchCallsInitially = api.get.mock.calls.filter(([u]) => u === '/events/ev1').length;
    expect(eventFetchCallsInitially).toBe(1);

    fireEvent.click(screen.getByRole('link', { name: /landing builder/i }));
    expect(screen.getByText('Template, Hero & Theme')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /form builder/i }));
    expect(screen.getByText('Dynamic Registration Form Builder')).toBeInTheDocument();

    const eventFetchCallsAfterTabs = api.get.mock.calls.filter(([u]) => u === '/events/ev1').length;
    expect(eventFetchCallsAfterTabs).toBe(1);
  });
});
