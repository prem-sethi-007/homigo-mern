import { expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { fakeApi, home, tenant } from './test/fakeApi';

const open = (path) => {
  window.history.pushState(null, '', path);
  render(<App />);
};

async function logInOnThisPage() {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'meera@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-horse' } });
  fireEvent.click(screen.getByRole('main').querySelector('button[type="submit"]'));
}

const listing = home(1);
const path = `/properties/${listing._id}`;
const withEmail = { ...listing, owner: { ...listing.owner, email: 'owner@example.com' } };
const routes = {
  'POST /auth/login': () => ({ data: { token: 'a-token', user: tenant } }),
  [`GET ${path}`]: ({ headers }) => ({
    data: { property: headers.Authorization ? withEmail : listing },
  }),
  'GET /favorites': () => ({ data: { properties: [] } }),
};

test('an unknown address says so instead of showing an empty page', async () => {
  fakeApi({});
  open('/no-such-page');
  expect(await screen.findByText('Page not found.')).toBeTruthy();
});

test('a visitor is asked to log in to contact an owner, then returns to the listing', async () => {
  fakeApi(routes);
  open(path);
  fireEvent.click(await screen.findByRole('link', { name: 'Log in to contact owner' }));
  await logInOnThisPage();

  const contact = await screen.findByRole('link', { name: 'Contact owner' });
  expect(contact.getAttribute('href')).toMatch(/^mailto:owner@example\.com/);
  expect(window.location.pathname).toBe(path);
});

test('after logging in, the user lands on the page they first asked for', async () => {
  fakeApi(routes);
  open('/favorites');
  await logInOnThisPage();
  expect(await screen.findByText('Saved properties.')).toBeTruthy();
});

test('logging in without a page in mind opens the dashboard', async () => {
  fakeApi(routes);
  open('/login');
  await logInOnThisPage();
  expect(await screen.findByText(/Welcome back, Meera/)).toBeTruthy();
});

test('logging out on a private page opens the home page', async () => {
  fakeApi(routes);
  open('/login');
  await logInOnThisPage();
  await screen.findByText(/Welcome back, Meera/);
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  await screen.findByText('Create a free account →');
  expect(window.location.pathname).toBe('/');
});
