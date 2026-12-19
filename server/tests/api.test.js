process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

const TZ = { 'X-TZ-Offset': '330' }; // India

async function signUp(overrides = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Asha', email: 'asha@example.com', password: 'secret123', ...overrides });
  return res;
}

async function authHeaders(overrides) {
  const res = await signUp(overrides);
  return { Authorization: `Bearer ${res.body.token}`, ...TZ };
}

const addTopic = (headers, body = {}) =>
  request(app)
    .post('/api/topics')
    .set(headers)
    .send({ title: 'Closures', category: 'JavaScript', confidence: 3, ...body });

describe('Auth', () => {
  test('register returns a token and hides the password', async () => {
    const res = await signUp();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('duplicate email is rejected', async () => {
    await signUp();
    expect((await signUp()).status).toBe(409);
  });

  test('invalid registration data is rejected with field errors', async () => {
    const res = await signUp({ email: 'nope', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  test('login works with the right password only', async () => {
    await signUp();
    const ok = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'secret123' });
    const bad = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong' });
    expect(ok.status).toBe(200);
    expect(bad.status).toBe(401);
  });

  test('protected routes need a token', async () => {
    expect((await request(app).get('/api/topics')).status).toBe(401);
    expect((await request(app).get('/api/stats')).status).toBe(401);
  });
});

describe('Topics', () => {
  test('creating a topic validates input', async () => {
    const h = await authHeaders();
    expect((await addTopic(h, { title: '' })).status).toBe(400);
    expect((await addTopic(h, { category: 'Cooking' })).status).toBe(400);
    expect((await addTopic(h, { confidence: 9 })).status).toBe(400);
  });

  test('a new topic starts at the stage that matches its confidence', async () => {
    const h = await authHeaders();
    const weak = await addTopic(h, { confidence: 1 });
    const strong = await addTopic(h, { title: 'Promises', confidence: 5 });
    expect(weak.body.stage).toBe(0);
    expect(strong.body.stage).toBe(3);
  });

  test('"revise today" topics appear in the due queue with a preview', async () => {
    const h = await authHeaders();
    await addTopic(h);
    const due = await request(app).get('/api/topics/due').set(h);
    expect(due.body.items).toHaveLength(1);
    expect(due.body.items[0].preview).toBeDefined();
  });

  test('topics scheduled for later are not due yet', async () => {
    const h = await authHeaders();
    await addTopic(h, { reviewNow: false });
    const due = await request(app).get('/api/topics/due').set(h);
    expect(due.body.items).toHaveLength(0);
  });

  test('list supports search, category and filter', async () => {
    const h = await authHeaders();
    await addTopic(h, { title: 'Closures' });
    await addTopic(h, { title: 'Indexes', category: 'MongoDB', reviewNow: false });

    const bySearch = await request(app).get('/api/topics?q=clos').set(h);
    expect(bySearch.body.total).toBe(1);

    const byCategory = await request(app).get('/api/topics?category=MongoDB').set(h);
    expect(byCategory.body.items[0].title).toBe('Indexes');

    const dueOnly = await request(app).get('/api/topics?filter=due').set(h);
    expect(dueOnly.body.total).toBe(1);
  });

  test('update changes text fields but not the schedule', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h)).body;
    const res = await request(app)
      .put(`/api/topics/${t._id}`)
      .set(h)
      .send({ title: 'Closures in depth', stage: 5 });
    expect(res.body.title).toBe('Closures in depth');
    expect(res.body.stage).toBe(t.stage);
  });

  test('invalid ids return 400', async () => {
    const h = await authHeaders();
    expect((await request(app).delete('/api/topics/abc').set(h)).status).toBe(400);
  });
});

describe('Reviews', () => {
  test('rating Good moves the topic up a stage and out of today\'s queue', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h, { confidence: 3 })).body; // stage 1

    const res = await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 3 });
    expect(res.status).toBe(200);
    expect(res.body.topic.stage).toBe(2);
    expect(res.body.intervalDays).toBe(7);

    const due = await request(app).get('/api/topics/due').set(h);
    expect(due.body.items).toHaveLength(0);
  });

  test('rating Forgot resets to stage 0', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h, { confidence: 4 })).body; // stage 2
    const res = await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 1 });
    expect(res.body.topic.stage).toBe(0);
    expect(res.body.intervalDays).toBe(1);
  });

  test('invalid rating is rejected', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h)).body;
    expect((await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 5 })).status).toBe(400);
  });

  test('users cannot see or review each other\'s topics', async () => {
    const h1 = await authHeaders();
    const h2 = await authHeaders({ email: 'other@example.com', name: 'Other' });
    const t = (await addTopic(h1)).body;

    const list = await request(app).get('/api/topics').set(h2);
    expect(list.body.total).toBe(0);
    expect((await request(app).post(`/api/topics/${t._id}/review`).set(h2).send({ rating: 3 })).status).toBe(404);
    expect((await request(app).delete(`/api/topics/${t._id}`).set(h2)).status).toBe(404);
  });
});

describe('Stats', () => {
  test('summary reflects topics, due count, reviews and streak', async () => {
    const h = await authHeaders();
    const a = (await addTopic(h, { title: 'A' })).body;
    await addTopic(h, { title: 'B', category: 'React' });

    let stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.total).toBe(2);
    expect(stats.dueToday).toBe(2);
    expect(stats.streak).toBe(0);

    await request(app).post(`/api/topics/${a._id}/review`).set(h).send({ rating: 3 });

    stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.dueToday).toBe(1);
    expect(stats.reviewsToday).toBe(1);
    expect(stats.streak).toBe(1);
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.last7Days[6].count).toBe(1);
    expect(stats.byCategory.map((c) => c.category).sort()).toEqual(['JavaScript', 'React']);
  });

  test('summary includes analytics: ratings, recall rate, heatmap and forecast', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h)).body;
    await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 3 });

    const stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.totalReviews).toBe(1);
    expect(stats.ratings.good).toBe(1);
    expect(stats.recallRate).toBe(100);
    expect(stats.last84Days).toHaveLength(84);
    expect(stats.last84Days[83].count).toBe(1);
    expect(stats.upcoming7).toHaveLength(7);
    expect(stats.weakTopics).toHaveLength(0);
  });

  test('recall rate is null before any review', async () => {
    const h = await authHeaders();
    const stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.recallRate).toBe(null);
  });

  test('the forecast counts topics scheduled for the coming days', async () => {
    const h = await authHeaders();
    // confidence 3 -> stage 1 -> next review in 3 days (index 2: tomorrow is index 0)
    await addTopic(h, { reviewNow: false });
    const stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.upcoming7[2].count).toBe(1);
    expect(stats.upcoming7[0].count).toBe(0);
  });

  test('topics that are forgotten show up under weak topics', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h, { title: 'Hard topic' })).body;
    await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 1 });

    const stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.weakTopics).toHaveLength(1);
    expect(stats.weakTopics[0].title).toBe('Hard topic');
    expect(stats.weakTopics[0].forgotCount).toBe(1);
  });

  test('deleting a topic also removes its review history', async () => {
    const h = await authHeaders();
    const t = (await addTopic(h)).body;
    await request(app).post(`/api/topics/${t._id}/review`).set(h).send({ rating: 3 });
    await request(app).delete(`/api/topics/${t._id}`).set(h);

    const stats = (await request(app).get('/api/stats').set(h)).body;
    expect(stats.total).toBe(0);
    expect(stats.streak).toBe(0);
  });
});
