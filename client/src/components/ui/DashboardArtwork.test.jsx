import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DashboardFox,
  SleepingCatIllustration,
} from './DashboardArtwork.jsx';

afterEach(cleanup);

const foxState = {
  completedCount: 0,
  completedHabits: 0,
  activeHabits: 1,
  openTasks: 1,
  taskCount: 1,
};

describe('Dashboard artwork', () => {
  it('shows the local sleeping-cat illustration accessibly', () => {
    render(<SleepingCatIllustration />);

    expect(
      screen.getByRole('img', { name: 'A sleeping cat resting on a stack of books' }),
    ).toBeInTheDocument();
  });

  it('reacts to real completion changes and can be playfully tapped', () => {
    const { container, rerender } = render(<DashboardFox {...foxState} />);

    expect(screen.getByText('Spirit companion')).toBeInTheDocument();
    expect(container.querySelector('.dashboard-fox')).not.toHaveClass(
      'dashboard-fox--hop',
    );

    rerender(
      <DashboardFox
        {...foxState}
        completedCount={1}
        completedHabits={1}
        openTasks={0}
      />,
    );

    expect(screen.getByText('All caught up')).toBeInTheDocument();
    expect(container.querySelector('.dashboard-fox')).toHaveClass(
      'dashboard-fox--hop',
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Give your spirit companion a little hop',
      }),
    );
    expect(container.querySelector('.dashboard-fox')).toHaveClass(
      'dashboard-fox--hop',
    );
  });

  it('does not show the sleeping state when there is nothing to complete', () => {
    render(
      <DashboardFox
        completedCount={0}
        completedHabits={0}
        activeHabits={0}
        openTasks={0}
        taskCount={0}
      />,
    );

    expect(screen.getByText('Spirit companion')).toBeInTheDocument();
    expect(screen.queryByText('All caught up')).not.toBeInTheDocument();
  });
});
