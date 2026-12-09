import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import PublicEventPage from '../pages/public/PublicEventPage';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

const publicPayload = {
  event: {
    _id: 'ev1',
    slug: 'techfest-2027',
    title: 'TechFest 2027',
    category: 'Technology',
    mode: 'offline',
    venue: 'Main Auditorium',
    eventDate: '2027-03-01T00:00:00.000Z',
    startTime: '10:00',
    endTime: '17:00',
    organizerName: 'CodeSpark',
    contactEmail: 'team@codespark.in',
    landingConfig: {
      templateId: 'modern',
      theme: { primaryColor: '#2563eb', accentColor: '#0f172a', fontFamily: 'Inter' },
      hero: { heading: 'TechFest 2027', subheading: 'Join us!', highlights: [] },
      sections: [
        {
          id: 'sec-about',
          type: 'about',
          title: 'About the Event',
          enabled: true,
          data: { content: 'Great tech event.' },
        },
      ],
    },
    formSchema: [
      { id: 'f-name', label: 'Full Name', type: 'short_text', required: true, options: [] },
      { id: 'f-email', label: 'Email', type: 'email', required: true, options: [] },
    ],
  },
  availability: {
    isOpen: true,
    overallRemainingSeats: 10,
    categories: [
      {
        _id: 'cat1',
        name: 'Student Pass',
        description: 'Free student entry',
        quantity: 20,
        bookedCount: 10,
        remainingSeats: 10,
      },
    ],
  },
};

describe('Phase 5 Public Event & Registration UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders public landing page, validates form, and shows confirmation page on submit', async () => {
    api.get.mockResolvedValue({ data: publicPayload });
    api.post.mockResolvedValue({
      data: {
        message: 'Registration confirmed!',
        registration: {
          registrationCode: 'REG-1234ABCD',
          participantName: 'Rahul Sharma',
          participantEmail: 'rahul@example.com',
          ticketCategoryName: 'Student Pass',
        },
        eventSummary: publicPayload.event,
        emailStatus: { sent: true },
      },
    });

    render(
      <MemoryRouter initialEntries={['/event/techfest-2027']}>
        <Routes>
          <Route path="/event/:slug" element={<PublicEventPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Student Pass')).toBeInTheDocument();
    });
    expect(screen.getByText('10 seats remaining')).toBeInTheDocument();

    // Submit empty -> client validation shows inline errors
    fireEvent.click(screen.getByRole('button', { name: /complete free registration/i }));
    expect(screen.getByText('Full Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email is required.')).toBeInTheDocument();

    // Fill valid fields & submit
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Rahul Sharma' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'rahul@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /complete free registration/i }));

    await waitFor(() => {
      expect(screen.getByText('Registration Confirmed!')).toBeInTheDocument();
    });
    expect(screen.getByText('REG-1234ABCD')).toBeInTheDocument();
  });

  it('shows closed banner when registrations are closed or sold out', async () => {
    api.get.mockResolvedValue({
      data: {
        ...publicPayload,
        availability: {
          ...publicPayload.availability,
          isOpen: false,
          closedMessage: 'All seats are sold out!',
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/event/techfest-2027']}>
        <Routes>
          <Route path="/event/:slug" element={<PublicEventPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('All seats are sold out!')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('button', { name: /complete free registration/i })
    ).not.toBeInTheDocument();
  });
});
