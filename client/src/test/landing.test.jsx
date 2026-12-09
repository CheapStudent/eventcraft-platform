import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import LandingRenderer from '../components/public/LandingRenderer';
import LandingBuilderPage from '../pages/dashboard/LandingBuilderPage';
import { moveArrayItem } from '../utils/landingHelpers';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

const mockEvent = {
  _id: 'ev1',
  title: 'TechFest 2027',
  slug: 'techfest-2027',
  category: 'Technology',
  mode: 'offline',
  venue: 'Main Auditorium',
  eventDate: '2027-02-15T00:00:00.000Z',
  startTime: '10:00',
  endTime: '17:00',
  status: 'draft',
  landingConfig: {
    templateId: 'modern',
    theme: { primaryColor: '#2563eb', accentColor: '#0f172a', fontFamily: 'Inter' },
    hero: {
      heading: 'TechFest 2027 Hero',
      subheading: 'Build together',
      bannerUrl: '',
      highlights: ['Free Entry'],
    },
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: { content: 'Welcome to TechFest!' },
      },
      {
        id: 'sec-faq',
        type: 'faq',
        title: 'FAQs',
        enabled: false,
        data: { items: [{ question: 'Hidden?', answer: 'Yes' }] },
      },
    ],
  },
};

describe('Phase 3 Landing Page Builder & Renderer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return { data: { organization: { _id: 'org1', name: 'CodeSpark', email: 'a@b.com' } } };
      }
      if (url === '/events/ev1') {
        return { data: { event: mockEvent, ticketCategories: [] } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    api.patch.mockResolvedValue({ data: { event: mockEvent } });
  });

  it('moveArrayItem reorders items and respects array bounds', () => {
    expect(moveArrayItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveArrayItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveArrayItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });

  it('LandingRenderer renders enabled sections and hides disabled ones', () => {
    render(<LandingRenderer event={mockEvent} landingConfig={mockEvent.landingConfig} />);
    expect(screen.getByText('TechFest 2027 Hero')).toBeInTheDocument();
    expect(screen.getByText('About the Event')).toBeInTheDocument();
    expect(screen.queryByText('FAQs')).not.toBeInTheDocument();
  });

  it('LandingBuilderPage loads, opens preview modal, and saves landingConfig', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/events/ev1/landing-builder']}>
          <Routes>
            <Route
              path="/dashboard/events/:id/landing-builder"
              element={<LandingBuilderPage />}
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Template, Hero & Theme')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /preview page/i }));
    expect(screen.getByText(/pre-publish preview/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close preview/i }));

    fireEvent.click(screen.getByRole('button', { name: /save landing page/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/events/ev1/landing', mockEvent.landingConfig);
    });
  });
});
