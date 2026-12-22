const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-internal-request-scheduler';
const resourceUrl = sandboxBase + slug;
const strInternalRequestScheduler = starkinfra.strInternalRequestScheduler;
const id = '5629499534213120';

const configuration = {
    settlementPercentage: '80',
    settlementAmount: 2000000,
    electronicPercentage: '50',
    electronicAmount: 1000000,
};

const filters = {
    limit: 10,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    status: ['active', 'failed'],
};

const expectedFilters = [
    ['limit', '10'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['status', 'active,failed'],
];

const logFilters = {
    limit: 5,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    types: ['updating', 'updated'],
    schedulerIds: ['1', '2'],
};

const expectedLogFilters = [
    ['limit', '5'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['types', 'updating,updated'],
    ['schedulerIds', '1,2'],
];

describe('TestStrInternalRequestSchedulerAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrInternalRequestScheduler({})), [
            'id',
            'settlementPercentage',
            'settlementAmount',
            'electronicPercentage',
            'electronicAmount',
            'bankCode',
            'status',
            'created',
            'updated',
        ]);
    });

    it('the log keeps the documented attributes in order', () => {
        assert.deepStrictEqual(
            Object.keys(new (require('../../sdk/strInternalRequestScheduler/log/log.js').Log)({})),
            ['id', 'scheduler', 'type', 'errors', 'created'],
        );
    });

    it('exports the documented functions and the log', () => {
        assert.deepStrictEqual(
            Object.keys(strInternalRequestScheduler).sort(),
            ['StrInternalRequestScheduler', 'create', 'get', 'log', 'page', 'query', 'update'],
        );
        assert.deepStrictEqual(Object.keys(strInternalRequestScheduler.log).sort(), ['get', 'page', 'query']);
    });

    it('the constructor formats the datetimes', () => {
        let scheduler = new starkinfra.StrInternalRequestScheduler({
            created: new Date(Date.UTC(2022, 0, 1)),
            updated: new Date(Date.UTC(2022, 0, 1, 0, 0, 2)),
        });
        assert.strictEqual(scheduler.created, '2022-01-01T00:00:00.000+00:00');
        assert.strictEqual(scheduler.updated, '2022-01-01T00:00:02.000+00:00');
    });
});

describe('TestStrInternalRequestSchedulerCreate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('create sends the scheduler as given', async () => {
        let cases = [
            ['a scheduler with one value per account',
                new starkinfra.StrInternalRequestScheduler({settlementPercentage: '80', electronicAmount: 1000000}),
                {settlementPercentage: '80', electronicAmount: 1000000}],
            ['both values of an account reach the API',
                new starkinfra.StrInternalRequestScheduler(configuration),
                configuration],
            ['a plain object with an unknown key',
                {settlementPercentage: '80', unknownKey: 1},
                {settlementPercentage: '80', unknownKey: 1}],
            ['no field at all', new starkinfra.StrInternalRequestScheduler({}), {}],
        ];
        for (let [name, scheduler, expected] of cases) {
            fakeApi([{data: fixture(slug, 'POST /v2/' + slug)}]);
            let created = await strInternalRequestScheduler.create(scheduler, {user: user});
            assert.deepStrictEqual(JSON.parse(requests[0].data), expected, name);
            assert.strictEqual(requests[0].method.toUpperCase(), 'POST', name);
            assert.strictEqual(requests[0].url, resourceUrl, name);
            assertSigned(user, requests[0]);
            assert.ok(created instanceof starkinfra.StrInternalRequestScheduler, name);
            assert.strictEqual(created.id, id, name);
            assert.strictEqual(created.status, 'created', name);
            restoreApi();
        }
    });

    it('raises the Core InputErrors with the code of the API on a 400', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'schedulerAlreadyExists', message: 'A scheduler already exists'}]}}]);
        await assert.rejects(strInternalRequestScheduler.create({settlementPercentage: '80'}, {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.status, 400);
            assert.strictEqual(error.errors[0].code, 'schedulerAlreadyExists');
            return true;
        });
    });

    it('raises InternalServerError with status 500 on a 500', async () => {
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(strInternalRequestScheduler.create({settlementPercentage: '80'}, {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('create failures are not input errors', async () => {
        let failures = [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}];
        for (let failure of failures) {
            fakeApi([failure]);
            await assert.rejects(strInternalRequestScheduler.create({settlementPercentage: '80'}, {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
    });
});

describe('TestStrInternalRequestSchedulerUpdate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('update sends only the informed fields', async () => {
        let cases = [
            ['one field', {settlementPercentage: '50'}, {settlementPercentage: '50'}],
            ['one value per account', {settlementPercentage: '50', electronicAmount: 1000000}, {settlementPercentage: '50', electronicAmount: 1000000}],
            ['null and undefined are dropped', {settlementPercentage: '50', settlementAmount: null, electronicAmount: undefined}, {settlementPercentage: '50'}],
            ['a zero amount and an empty percentage are informed values', {settlementAmount: 0, electronicPercentage: ''}, {settlementAmount: 0, electronicPercentage: ''}],
        ];
        for (let [name, fields, expected] of cases) {
            fakeApi([{data: fixture(slug, 'PATCH /v2/' + slug + '/:id')}]);
            let updated = await strInternalRequestScheduler.update(id, {...fields, user: user});
            assert.strictEqual(requests[0].method.toUpperCase(), 'PATCH', name);
            assert.strictEqual(requests[0].url, resourceUrl + '/' + id, name);
            assert.deepStrictEqual(JSON.parse(requests[0].data), expected, name);
            assertSigned(user, requests[0]);
            assert.ok(updated instanceof starkinfra.StrInternalRequestScheduler, name);
            assert.strictEqual(updated.id, id, name);
            assert.strictEqual(updated.settlementPercentage, '50', name);
            restoreApi();
        }
    });

    it('update maps every field', async () => {
        fakeApi([{data: fixture(slug, 'PATCH /v2/' + slug + '/:id')}]);
        await strInternalRequestScheduler.update(id, {...configuration, user: user});
        assert.deepStrictEqual(JSON.parse(requests[0].data), {
            settlementPercentage: '80',
            settlementAmount: 2000000,
            electronicPercentage: '50',
            electronicAmount: 1000000,
        });
    });

    it('update without fields sends an empty body', async () => {
        fakeApi([{data: fixture(slug, 'PATCH /v2/' + slug + '/:id')}]);
        await strInternalRequestScheduler.update(id, {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'PATCH');
        assert.strictEqual(requests[0].url, resourceUrl + '/' + id);
        assert.deepStrictEqual(JSON.parse(requests[0].data), {});
        assertSigned(user, requests[0]);
    });

    it('update failures are not input errors unless the API answers 400', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strInternalRequestScheduler.update(id, {settlementPercentage: '50', user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(strInternalRequestScheduler.update(id, {settlementPercentage: '50', user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
        fakeApi([{status: 400, data: {errors: [{code: 'updatePending', message: 'An update is pending'}]}}]);
        await assert.rejects(strInternalRequestScheduler.update(id, {settlementPercentage: '50', user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'updatePending');
            return true;
        });
    });
});

describe('TestStrInternalRequestSchedulerRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/:id');
        fakeApi([{data: body}]);
        let scheduler = await strInternalRequestScheduler.get(id, {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/' + id);
        assertSigned(user, requests[0]);
        assert.ok(scheduler instanceof starkinfra.StrInternalRequestScheduler);
        for (let [key, value] of Object.entries(body.scheduler)) {
            assert.deepStrictEqual(scheduler[key], value, key);
        }
        assert.strictEqual(scheduler.electronicPercentage, '');
        assert.strictEqual(scheduler.settlementAmount, 0);
        assert.strictEqual(scheduler.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(scheduler.updated, '2022-01-01T00:00:02.000000+00:00');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/' + slug)}]);
        let entities = await collect(strInternalRequestScheduler.query({user: user, ...filters}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), expectedFilters);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), [id]);
    });

    it('page sends every filter and the cursor, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/' + slug);
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strInternalRequestScheduler.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), [id]);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strInternalRequestScheduler.get(id, {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strInternalRequestScheduler.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'schedulerNotAvailable', message: 'The scheduler is not available yet'}]}}]);
        await assert.rejects(strInternalRequestScheduler.get(id, {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'schedulerNotAvailable');
            return true;
        });
    });
});

describe('TestStrInternalRequestSchedulerLog', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get keeps the snapshot of the scheduler as the API sent it', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/log/:id');
        fakeApi([{data: body}]);
        let log = await strInternalRequestScheduler.log.get('5718398139318272', {user: user});
        assert.strictEqual(requests[0].url, resourceUrl + '/log/5718398139318272');
        assert.strictEqual(log.id, body.log.id);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(log.scheduler, body.log.scheduler);
        assert.strictEqual(log.scheduler.settlementPercentage, '80');
        assert.strictEqual(log.type, 'active');
        assert.deepStrictEqual(log.errors, []);
        assert.strictEqual(log.created, '2022-01-01T00:00:02.000000+00:00');
    });

    it('a failed log keeps each error code and message', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/log/:id');
        body.log.type = 'failed';
        body.log.errors = [{code: 'rejectedByBacen', message: 'The BCB rejected the scheduler'}];
        fakeApi([{data: body}]);
        let log = await strInternalRequestScheduler.log.get('5718398139318272', {user: user});
        assert.strictEqual(log.type, 'failed');
        assert.deepStrictEqual(log.errors, [{code: 'rejectedByBacen', message: 'The BCB rejected the scheduler'}]);
    });

    it('query and page send every filter', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/' + slug + '/log')}]);
        let logs = await collect(strInternalRequestScheduler.log.query({user: user, ...logFilters}));
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), expectedLogFilters);
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(logs[0].scheduler.id, id);
        let body = fixture(slug, 'GET /v2/' + slug + '/log');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [page, cursor] = await strInternalRequestScheduler.log.page({cursor: 'abc', user: user, ...logFilters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedLogFilters]);
        assert.strictEqual(cursor, 'next');
        assert.strictEqual(page.length, 1);
    });
});
