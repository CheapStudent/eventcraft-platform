import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import FormBuilderPage from '../pages/dashboard/FormBuilderPage';
import { validateDynamicFormClient } from '../utils/formHelpers';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
  resolveAssetUrl: (path) => path || '',
}));

const mockEvent = {
  _id: 'ev1',
  title: 'TechFest 2027',
  slug: 'techfest-2027',
  status: 'draft',
  eventDate: '2027-02-15T00:00:00.000Z',
  startTime: '10:00',
  endTime: '17:00',
  formSchema: [
    {
      id: 'field-full-name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      placeholder: 'Enter name',
      options: [],
    },
    {
      id: 'field-email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'you@example.com',
      options: [],
    },
  ],
};

describe('Phase 4 Dynamic Form Builder', () => {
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

  it('validateDynamicFormClient enforces required, email, and phone rules', () => {
    const schema = [
      { id: 'f1', label: 'Name', type: 'short_text', required: true },
      { id: 'f2', label: 'Email', type: 'email', required: true },
      { id: 'f3', label: 'Phone', type: 'phone', required: false },
    ];
    const errs = validateDynamicFormClient(schema, { f1: '', f2: 'bad', f3: '12' });
    expect(errs.f1).toBe('Name is required.');
    expect(errs.f2).toMatch(/valid email/i);
    expect(errs.f3).toMatch(/valid phone/i);
  });

  it('FormBuilderPage adds preset field, tests live validation, and saves formSchema', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/events/ev1/form-builder']}>
          <Routes>
            <Route path="/dashboard/events/:id/form-builder" element={<FormBuilderPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Dynamic Registration Form Builder')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /college \/ university/i }));
    expect(screen.getByLabelText(/college \/ university/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /test form validation/i }));
    expect(screen.getByText('Full Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email Address is required.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /save form/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        '/events/ev1/form',
        expect.objectContaining({
          fields: expect.arrayContaining([
            expect.objectContaining({ label: 'College / University' }),
          ]),
        })
      );
    });
  });
});
