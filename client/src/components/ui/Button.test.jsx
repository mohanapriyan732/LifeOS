import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button.jsx';

describe('Button', () => {
  it('renders its label and is disabled while loading', () => {
    render(<Button loading>Save settings</Button>);
    const button = screen.getByRole('button', { name: /save settings/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('uses the requested variant and size classes', () => {
    render(
      <Button variant="secondary" size="sm">
        Cancel
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Cancel' });
    expect(button.className).toContain('border-line');
    expect(button.className).toContain('h-9');
  });

  it('uses compact dimensions without default horizontal padding for icon buttons', () => {
    render(
      <>
        <Button size="icon" aria-label="Menu">
          <span />
        </Button>
        <Button size="icon-sm" aria-label="Clear search">
          <span />
        </Button>
      </>,
    );

    const iconButton = screen.getByRole('button', { name: 'Menu' });
    expect(iconButton.className).toContain('w-9');
    expect(iconButton.className).toContain('p-0');
    expect(iconButton.className).not.toContain('px-4');

    const compactIconButton = screen.getByRole('button', { name: 'Clear search' });
    expect(compactIconButton.className).toContain('w-7');
    expect(compactIconButton.className).toContain('p-0');
    expect(compactIconButton.className).not.toContain('px-4');
  });
});
