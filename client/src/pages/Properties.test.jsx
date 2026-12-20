import { expect, test } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Properties from './Properties';
import { deferred, fakeApi, home } from '../test/fakeApi';

const open = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <Properties />
      </AuthProvider>
    </MemoryRouter>
  );
const searchCity = (city) => {
  fireEvent.change(screen.getByLabelText('City'), { target: { value: city } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
};
const titles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

test('a slow answer to an older search does not replace the newer one', async () => {
  const slow = deferred();
  fakeApi({
    'GET /properties': ({ params }) => {
      if (params.city === 'Delhi') return slow.promise;
      if (params.city === 'Pune') return { data: { properties: [home(2)], total: 1 } };
      return { data: { properties: [home(1)], total: 1 } };
    },
  });
  open();
  await screen.findByText('Home 1');

  searchCity('Delhi');
  searchCity('Pune');
  await screen.findByText('Home 2');
  slow.resolve({ data: { properties: [home(3)], total: 1 } });
  await new Promise((r) => setTimeout(r, 20));

  expect(titles()).toEqual(['Home 2']);
});

test('shows the full count, and loads further pages on request', async () => {
  const asked = [];
  fakeApi({
    'GET /properties': ({ params }) => {
      asked.push(params);
      const page = params.page || 1;
      return {
        data: { properties: page === 1 ? [home(1), home(2)] : [home(3)], total: 3, page, pages: 2 },
      };
    },
  });
  open();
  expect(await screen.findByText('3 listings')).toBeTruthy();
  expect(titles()).toEqual(['Home 1', 'Home 2']);

  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  await screen.findByText('Home 3');

  expect(titles()).toEqual(['Home 1', 'Home 2', 'Home 3']);
  expect(asked.at(-1).page).toBe(2);
  expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
});

test('a listing that moved onto the next page is not shown twice', async () => {
  fakeApi({
    'GET /properties': ({ params }) => ({
      data: { properties: params.page === 2 ? [home(2), home(3)] : [home(1), home(2)], total: 4, pages: 2 },
    }),
  });
  open();
  await screen.findByText('Home 1');
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  await screen.findByText('Home 3');
  expect(titles()).toEqual(['Home 1', 'Home 2', 'Home 3']);
});

test('if the next page fails, the listings stay and it can be tried again', async () => {
  let fail = true;
  fakeApi({
    'GET /properties': ({ params }) => {
      if (params.page === 2 && fail) return { status: 500, data: { message: 'Server error' } };
      return { data: { properties: [home(params.page || 1)], total: 2, pages: 2 } };
    },
  });
  open();
  await screen.findByText('Home 1');
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(await screen.findByText(/Could not load more/)).toBeTruthy();
  expect(titles()).toEqual(['Home 1']);

  fail = false;
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  await waitFor(() => expect(titles()).toEqual(['Home 1', 'Home 2']));
  expect(screen.queryByText(/Could not load more/)).toBeNull();
});
