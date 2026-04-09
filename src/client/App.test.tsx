import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { App } from '@/client/App';

describe('App', () => {
  it('renders maintenance navigation for both modules', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /statement review/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /matching/i })).toBeInTheDocument();
  });
});
