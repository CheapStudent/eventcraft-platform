import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

describe('Phase 7 Bonus Admin Panel UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (url) => {
      if (url === '/admin/me') {
        return { data: { admin: { _id: 'a1', email: 'admin@eventcraft.local' } } };
      }
      if (url === '/admin/overview') {
        return {
          data: {
            stats: {
              totalOrganizations: 2,
              activeOrganizations: 2,
              totalEvents: 3,
              publishedEvents: 2,
              totalRegistrations: 25,
            },
            organizations: [
              {
                _id: 'org1',
                name: 'CodeSpark Club',
                email: 'team@codespark.in',
                eventCount: 2,
                isActive: true,
              },
            ],
            events: [
              {
                _id: 'ev1',
                title: 'TechFest 2027',
                slug: 'techfest-2027',
                organizationId: { name: 'CodeSpark Club' },
                registrationCount: 25,
                status: 'published',
              },
            ],
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    api.patch.mockResolvedValue({ data: { message: 'Updated!' } });
  });

  it('renders platform totals and triggers org toggle & event takedown', async () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('EventCraft Admin Panel')).toBeInTheDocument();
    });

    expect(screen.getAllByText('CodeSpark Club').length).toBeGreaterThan(0);
    expect(screen.getByText('TechFest 2027')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /deactivate/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/admin/orgs/org1/toggle');
    });

    fireEvent.click(screen.getByRole('button', { name: /take down/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/admin/events/ev1/takedown', {
        status: 'cancelled',
      });
    });
  });
});
