import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './AppLayout.jsx';
import { DAILY_QUOTES, getDailyQuoteIndex } from '../../lib/dailyQuotes.js';

const mocks = vi.hoisted(() => ({
  toggleTheme: vi.fn(),
}));

vi.mock('../../context/SettingsContext.jsx', () => ({
  useSettings: () => ({
    user: { name: 'Mohan', email: 'mohan@lifeos.local' },
    settings: { timezone: 'Asia/Kolkata' },
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock('../../context/ThemeContext.jsx', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: mocks.toggleTheme }),
}));

function CurrentPath() {
  const location = useLocation();
  return <output data-testid="current-path">{location.pathname}</output>;
}

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CurrentPath />} />
          <Route path="settings" element={<CurrentPath />} />
          <Route path="tasks" element={<CurrentPath />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  afterEach(cleanup);

  beforeEach(() => {
    mocks.toggleTheme.mockClear();
  });

  it('keeps the user menu open and closes it on outside interaction', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }));
    expect(screen.getByRole('menu', { name: 'User menu' })).toBeInTheDocument();
    expect(screen.getByText('mohan@lifeos.local')).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu', { name: 'User menu' })).not.toBeInTheDocument();
  });

  it('navigates from the user menu to account settings', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'User menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Account settings' }));

    expect(screen.getByTestId('current-path')).toHaveTextContent('/settings');
    expect(screen.queryByRole('menu', { name: 'User menu' })).not.toBeInTheDocument();
  });

  it('navigates from the sidebar without collapsing it', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));

    expect(screen.getByTestId('current-path')).toHaveTextContent('/tasks');
    expect(document.querySelector('aside')).toHaveAttribute('data-collapsed', 'false');
  });

  it('keeps the collapsed sidebar as an accessible icon rail', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

    const sidebar = document.querySelector('aside');
    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    expect(sidebar.className).toContain('w-16');
    expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('title', 'Tasks');
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });

  it('uses the theme context when toggling the theme', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(mocks.toggleTheme).toHaveBeenCalledOnce();
  });

  it('shows a stable daily quote and previews another without replacing it', () => {
    renderLayout();

    const inspiration = screen.getByRole('region', { name: 'Daily inspiration' });
    const getQuote = () => within(inspiration).getByTestId('daily-quote-text');
    const dailyIndex = getDailyQuoteIndex();

    expect(getQuote()).toHaveTextContent(DAILY_QUOTES[dailyIndex]);
    expect(screen.queryByRole('searchbox', { name: 'Global search' })).not.toBeInTheDocument();

    fireEvent.click(
      within(inspiration).getByRole('button', { name: 'Show another quote' }),
    );

    expect(getQuote()).toHaveTextContent(
      DAILY_QUOTES[(dailyIndex + 1) % DAILY_QUOTES.length],
    );
  });

  it('uses the browser favicon for the in-app logo mark', () => {
    renderLayout();

    expect(screen.getByRole('banner').querySelector('img')).toHaveAttribute(
      'src',
      '/favicon.svg',
    );
  });
});
