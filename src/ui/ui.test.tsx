import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Badge, Button, Heading, Panel, Screen, Text, TextField, TimerBar } from './index';

afterEach(cleanup);

test('Screen, Panel, Heading and Text render their children', () => {
  render(
    <Screen>
      <Panel>
        <Heading level={2}>Today</Heading>
        <Text>Seven Prompts await.</Text>
      </Panel>
    </Screen>,
  );
  expect(screen.getByRole('main')).toBeTruthy();
  expect(screen.getByRole('heading', { level: 2, name: 'Today' })).toBeTruthy();
  expect(screen.getByText('Seven Prompts await.')).toBeTruthy();
});

test('Button fires onClick', () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Start</Button>);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('Button does not fire onClick when disabled', () => {
  const onClick = vi.fn();
  render(
    <Button onClick={onClick} disabled>
      Start
    </Button>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(onClick).not.toHaveBeenCalled();
});

test('TextField is labeled and has typing helpers turned off', () => {
  render(<TextField label="Your answer" enterKeyHint="send" />);
  const input = screen.getByRole('textbox', { name: 'Your answer' });
  expect(input.getAttribute('autocapitalize')).toBe('off');
  expect(input.getAttribute('autocorrect')).toBe('off');
  expect(input.getAttribute('spellcheck')).toBe('false');
  expect(input.getAttribute('enterkeyhint')).toBe('send');
});

test('TimerBar exposes its progress as a progressbar', () => {
  render(<TimerBar fraction={0.42} label="Time left" />);
  const bar = screen.getByRole('progressbar', { name: 'Time left' });
  expect(bar.getAttribute('aria-valuenow')).toBe('42');
  expect(bar.getAttribute('aria-valuemin')).toBe('0');
  expect(bar.getAttribute('aria-valuemax')).toBe('100');
});

test('TimerBar clamps out-of-range fractions and marks the low state', () => {
  const { rerender } = render(<TimerBar fraction={1.7} />);
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  rerender(<TimerBar fraction={0.1} />);
  const bar = screen.getByRole('progressbar');
  expect(bar.getAttribute('aria-valuenow')).toBe('10');
  expect(bar.className).toContain('bb-timer--low');
});

test('Badge renders its label for categories and tiers', () => {
  render(
    <>
      <Badge>Fashion</Badge>
      <Badge tier={4}>Legend</Badge>
    </>,
  );
  expect(screen.getByText('Fashion')).toBeTruthy();
  expect(screen.getByText('Legend')).toBeTruthy();
});
