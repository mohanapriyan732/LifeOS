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
});
