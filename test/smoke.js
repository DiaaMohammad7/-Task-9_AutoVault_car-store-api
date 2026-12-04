// End-to-end smoke test. Requires: server running + `npm run seed` executed.
// Usage: npm test        (BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD can be overridden)
const BASE = process.env.BASE_URL || 'http://localhost:5000';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@autovault.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin12345';

let passed = 0;
let failed = 0;

const check = (name, cond, extra) => {
  if (cond) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}`, extra !== undefined ? JSON.stringify(extra) : ''); }
};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  return { status: res.status, data };
};

(async () => {
  const email = `tester${Date.now()}@test.com`;
  const future = new Date(Date.now() + 7 * 86400000).toISOString();
  let r;

  console.log('\n[Auth]');
  r = await call('POST', '/api/auth/signup', { body: { name: 'Tester', email, password: 'secret123', role: 'admin' } });
  check('signup returns 201 + token', r.status === 201 && !!r.data.token, r);
  check('signup ignores role=admin', r.data?.user?.role === 'user', r.data?.user);
  check('signup does not leak password', r.data?.user && r.data.user.password === undefined);
  const userToken = r.data?.token;

  r = await call('POST', '/api/auth/signup', { body: { name: 'Tester', email, password: 'secret123' } });
  check('duplicate email -> 409', r.status === 409, r);
  r = await call('POST', '/api/auth/signup', { body: { name: 'NoEmail' } });
  check('signup missing fields -> 400', r.status === 400, r);

  r = await call('POST', '/api/auth/login', { body: { email, password: 'secret123' } });
  check('login ok -> 200 + token', r.status === 200 && !!r.data.token, r);
  r = await call('POST', '/api/auth/login', { body: { email, password: 'wrong' } });
  check('wrong password -> 401', r.status === 401, r);
  r = await call('POST', '/api/auth/login', { body: { email } });
  check('login missing password -> 400', r.status === 400, r);

  r = await call('GET', '/api/auth/profile');
  check('profile without token -> 401', r.status === 401, r);
  r = await call('GET', '/api/auth/profile', { token: 'garbage' });
  check('profile with bad token -> 401', r.status === 401, r);
  r = await call('GET', '/api/auth/profile', { token: userToken });
  check('profile ok', r.status === 200 && r.data.user.email === email, r);
  r = await call('PUT', '/api/auth/profile', { token: userToken, body: { name: 'New Name', phone: '0555', role: 'admin' } });
  check('update profile ok', r.status === 200 && r.data.user.name === 'New Name' && r.data.user.role === 'user', r);
  r = await call('POST', '/api/auth/logout');
  check('logout -> 200', r.status === 200, r);

  console.log('\n[Cars - public]');
  r = await call('GET', '/api/cars');
  check('list cars', r.status === 200 && Array.isArray(r.data.data) && r.data.total > 0, r.status);
  const carId = r.data?.data?.[0]?._id;
  r = await call('GET', '/api/cars?brand=bmw&condition=new');
  check('filter brand+condition', r.status === 200 && r.data.data.every((c) => c.brand === 'BMW' && c.condition === 'New'), r.data);
  r = await call('GET', '/api/cars?minPrice=30000&maxPrice=50000&sort=price');
  const prices = (r.data?.data || []).map((c) => c.price);
  check('price range + sort asc', r.status === 200 && prices.every((p) => p >= 30000 && p <= 50000) && prices.every((p, i) => i === 0 || p >= prices[i - 1]), prices);
  r = await call('GET', '/api/cars?search=supra');
  check('search by name', r.status === 200 && r.data.total >= 1, r.data);
  r = await call('GET', '/api/cars?limit=3&page=2');
  check('pagination', r.status === 200 && r.data.page === 2 && r.data.count <= 3 && r.data.totalPages >= 1, r.data);
  r = await call('GET', '/api/cars?condition=broken');
  check('invalid filter value -> 400', r.status === 400, r);
  r = await call('GET', '/api/cars?brand[$ne]=x');
  check('operator injection is harmless', r.status === 200, r);
  r = await call('GET', '/api/cars/featured');
  check('featured', r.status === 200 && r.data.data.every((c) => c.isFeatured), r);
  r = await call('GET', `/api/cars/${carId}`);
  check('get car by id', r.status === 200 && r.data.data._id === carId, r);
  r = await call('GET', '/api/cars/abc');
  check('invalid id -> 400', r.status === 400, r);
  r = await call('GET', '/api/cars/64b7f0f0f0f0f0f0f0f0f0f0');
  check('unknown id -> 404', r.status === 404, r);
  r = await call('GET', '/api/nope');
  check('unknown route -> 404', r.status === 404, r);

  console.log('\n[Cars - permissions]');
  const newCar = { brand: 'Lexus', model: 'LC500', year: 2024, price: 95000, mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', condition: 'New', color: 'White' };
  r = await call('POST', '/api/cars', { body: newCar });
  check('create car without token -> 401', r.status === 401, r);
  r = await call('POST', '/api/cars', { token: userToken, body: newCar });
  check('create car as user -> 403', r.status === 403, r);

  console.log('\n[Admin flow]');
  r = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  check('admin login (run npm run seed first)', r.status === 200 && r.data.user.role === 'admin', r);
  const adminToken = r.data?.token;

  r = await call('POST', '/api/cars', { token: adminToken, body: { brand: 'X' } });
  check('create car invalid -> 400', r.status === 400, r);
  r = await call('POST', '/api/cars', { token: adminToken, body: newCar });
  check('admin creates car -> 201', r.status === 201 && !!r.data.data._id, r);
  const createdId = r.data?.data?._id;
  r = await call('PUT', `/api/cars/${createdId}`, { token: adminToken, body: { price: 90000, isFeatured: true } });
  check('admin updates car', r.status === 200 && r.data.data.price === 90000, r);
  r = await call('PATCH', `/api/cars/${createdId}/availability`, { token: adminToken, body: { isAvailable: 'yes' } });
  check('availability invalid -> 400', r.status === 400, r);

  console.log('\n[Test drives]');
  r = await call('POST', '/api/test-drives', { body: { carId: createdId, requestedDate: future } });
  check('book without token -> 401', r.status === 401, r);
  r = await call('POST', '/api/test-drives', { token: userToken, body: { carId: 'abc', requestedDate: future } });
  check('invalid carId -> 400', r.status === 400, r);
  r = await call('POST', '/api/test-drives', { token: userToken, body: { carId: createdId, requestedDate: future, notes: 'Morning please' } });
  check('book test drive -> 201 Pending', r.status === 201 && r.data.data.status === 'Pending', r);
  const tdId = r.data?.data?._id;
  r = await call('GET', '/api/test-drives/my', { token: userToken });
  check('my test drives', r.status === 200 && r.data.count >= 1, r);
  r = await call('GET', '/api/test-drives', { token: userToken });
  check('list all as user -> 403', r.status === 403, r);
  r = await call('GET', '/api/test-drives', { token: adminToken });
  check('admin lists all (populated)', r.status === 200 && r.data.data[0].userId?.email !== undefined, r.data);
  r = await call('PATCH', `/api/test-drives/${tdId}/status`, { token: userToken, body: { status: 'Approved' } });
  check('user cannot change status -> 403', r.status === 403, r);
  r = await call('PATCH', `/api/test-drives/${tdId}/status`, { token: adminToken, body: { status: 'Banana' } });
  check('invalid status -> 400', r.status === 400, r);
  r = await call('PATCH', `/api/test-drives/${tdId}/status`, { token: adminToken, body: { status: 'Approved' } });
  check('admin approves', r.status === 200 && r.data.data.status === 'Approved', r);
  r = await call('PATCH', `/api/test-drives/${tdId}/status`, { token: adminToken, body: { status: 'Completed' } });
  check('admin completes', r.status === 200 && r.data.data.status === 'Completed', r);

  console.log('\n[Admin dashboard]');
  r = await call('GET', '/api/admin/stats', { token: userToken });
  check('stats as user -> 403', r.status === 403, r);
  r = await call('GET', '/api/admin/stats', { token: adminToken });
  check('stats', r.status === 200 && typeof r.data.data.availableCars === 'number' && typeof r.data.data.pendingTestDrives === 'number', r);
  r = await call('GET', '/api/admin/users', { token: adminToken });
  check('users list has no passwords', r.status === 200 && r.data.data.every((u) => u.password === undefined), r);

  console.log('\n[Cleanup]');
  r = await call('PATCH', `/api/cars/${createdId}/availability`, { token: adminToken, body: { isAvailable: false } });
  check('mark sold', r.status === 200 && r.data.data.isAvailable === false, r);
  r = await call('DELETE', `/api/cars/${createdId}`, { token: adminToken });
  check('admin deletes car', r.status === 200, r);
  r = await call('GET', `/api/cars/${createdId}`);
  check('deleted car -> 404', r.status === 404, r);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('\nCould not reach the server. Is it running? (npm run dev)\n', e.message);
  process.exit(1);
});
