import { expect, test } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { propertyService } from '../services/propertyService';
import { deferred, fakeApi, tenant } from '../test/fakeApi';

let auth;
function Probe() {
  auth = useAuth();
  return <p>{auth.loading ? 'loading' : auth.user?.name || 'logged out'}</p>;
}

async function openLoggedIn(routes) {
  localStorage.setItem('homigo_token', 'a-token');
  fakeApi({ 'GET /auth/me': () => ({ data: { user: tenant } }), ...routes });
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
  await screen.findByText(tenant.name);
}

test('when the login expires while the app is open, the user is logged out', async () => {
  await openLoggedIn({
    'GET /favorites': () => ({ status: 401, data: { message: 'Not authorized, token invalid' } }),
  });
  await act(() => propertyService.getFavorites().catch(() => {}));
  expect(await screen.findByText('logged out')).toBeTruthy();
  expect(localStorage.getItem('homigo_token')).toBeNull();
});

test('a server error does not log the user out', async () => {
  await openLoggedIn({ 'GET /favorites': () => ({ status: 500, data: {} }) });
  await act(() => propertyService.getFavorites().catch(() => {}));
  expect(screen.getByText(tenant.name)).toBeTruthy();
  expect(localStorage.getItem('homigo_token')).toBe('a-token');
});

test('a wrong password is only reported, it does not end a session', async () => {
  await openLoggedIn({
    'POST /auth/login': () => ({ status: 401, data: { message: 'Invalid email or password' } }),
  });
  await act(() => auth.login('a@example.com', 'wrong').catch(() => {}));
  expect(localStorage.getItem('homigo_token')).toBe('a-token');
});

test('one heart failing to save does not undo another', async () => {
  const slow = deferred();
  await openLoggedIn({
    'POST /favorites/first': () => slow.promise,
    'POST /favorites/second': () => ({ data: {} }),
  });

  let first;
  act(() => {
    first = auth.toggleFavorite('first').catch(() => {});
  });
  await act(() => auth.toggleFavorite('second'));
  await act(async () => {
    slow.resolve({ status: 500, data: {} });
    await first;
  });

  expect(auth.isFavorited('first')).toBe(false);
  expect(auth.isFavorited('second')).toBe(true);
});
