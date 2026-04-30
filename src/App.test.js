import { render, screen } from '@testing-library/react';
import App from './App';

test('renders attendance calculator title', () => {
  render(<App />);
  const titleElement = screen.getByText(/근태 계산기/i);
  expect(titleElement).toBeInTheDocument();
});
