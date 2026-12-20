import { AxiosError } from 'axios';
import api from '../services/api';

// Answers the app's requests without a server. `routes` maps "GET /properties"
// to a function that gets the request and returns (or resolves to)
// { status, data }. Interceptors still run, as they do in the real app.
export function fakeApi(routes) {
  api.defaults.adapter = async (config) => {
    const key = `${config.method.toUpperCase()} ${config.url}`;
    const route = routes[key];
    if (!route) throw new Error(`No fake answer for ${key}`);
    const { status = 200, data } = await route(config);
    const response = { status, data, config, headers: {} };
    if (status >= 400) {
      throw new AxiosError(`Status ${status}`, undefined, config, null, response);
    }
    return response;
  };
}

// A promise the test settles by hand, to control the order answers arrive in.
export function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

export const home = (n, fields) => ({
  _id: `64b000000000000000000${String(n).padStart(3, '0')}`,
  title: `Home ${n}`,
  type: 'flat',
  city: 'Jaipur',
  rent: 14000,
  available: true,
  owner: { _id: 'owner-1', name: 'Aarav Sharma' },
  ...fields,
});

export const tenant = {
  _id: 'tenant-1',
  name: 'Meera Kapoor',
  role: 'tenant',
  favorites: [],
};
