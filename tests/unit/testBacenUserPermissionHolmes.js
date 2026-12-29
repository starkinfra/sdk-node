const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'bacen-user-permission-holmes';
const resourceUrl = sandboxBase + slug;
const bacenUserPermissionHolmes = starkinfra.bacenUserPermissionHolmes;
const id = '5203062548709376';

const filters = {
    limit: 10,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    status: ['solved'],
    ids: ['1', '2'],
    tags: ['t'],
};

const expectedFilters = [
    ['limit', '10'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['status', 'solved'],
    ['ids', '1,2'],
    ['tags', 't'],
];

const logFilters = {
    limit: 5,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    types: ['solved'],
    holmesIds: ['1', '2'],
};

const expectedLogFilters = [
    ['limit', '5'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['types', 'solved'],
    ['holmesIds', '1,2'],
];

describe('TestBacenUserPermissionHolmesAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.BacenUserPermissionHolmes({})), [
            'id',
            'taxId',
            'tags',
            'bankCode',
            'status',
            'result',
            'permissions',
            'created',
            'updated',
        ]);
    });

    it('the log keeps the documented attributes in order', () => {
        assert.deepStrictEqual(
            Object.keys(new (require('../../sdk/bacenUserPermissionHolmes/log/log.js').Log)({})),
            ['id', 'holmes', 'type', 'errors', 'created'],
        );
    });

    it('exports the documented functions and the log', () => {
        assert.deepStrictEqual(
            Object.keys(bacenUserPermissionHolmes).sort(),
            ['BacenUserPermissionHolmes', 'create', 'get', 'log', 'page', 'query'],
        );
        assert.deepStrictEqual(Object.keys(bacenUserPermissionHolmes.log).sort(), ['get', 'page', 'query']);
    });

    it('the constructor formats the datetimes', () => {
        let holmes = new starkinfra.BacenUserPermissionHolmes({
            taxId: '012.345.678-90',
            created: new Date(Date.UTC(2022, 0, 1)),
            updated: new Date(Date.UTC(2022, 0, 1, 0, 0, 2)),
        });
        assert.strictEqual(holmes.created, '2022-01-01T00:00:00.000+00:00');
        assert.strictEqual(holmes.updated, '2022-01-01T00:00:02.000+00:00');
    });
});

describe('TestBacenUserPermissionHolmesCreate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('sends the holmes envelope, signed, to the infra sandbox', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/' + slug)}]);
        let holmes = new starkinfra.BacenUserPermissionHolmes({taxId: '012.345.678-90', tags: ['onboarding-check-0001']});
        let created = await bacenUserPermissionHolmes.create([holmes], {user: user});
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'POST');
        assert.strictEqual(requests[0].url, resourceUrl);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(JSON.parse(requests[0].data), {holmes: [{taxId: '012.345.678-90', tags: ['onboarding-check-0001']}]});
        assert.strictEqual(created.length, 1);
        assert.ok(created[0] instanceof starkinfra.BacenUserPermissionHolmes);
        assert.strictEqual(created[0].status, 'created');
    });

    it('sends every entity of a batch and omits the tags left out', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/' + slug)}]);
        let batch = [
            new starkinfra.BacenUserPermissionHolmes({taxId: '012.345.678-90'}),
            {taxId: '98.765.432/0001-00', unknownKey: 1},
        ];
        await bacenUserPermissionHolmes.create(batch, {user: user});
        assert.deepStrictEqual(JSON.parse(requests[0].data).holmes, [
            {taxId: '012.345.678-90'},
            {taxId: '98.765.432/0001-00', unknownKey: 1},
        ]);
    });

    it('raises the Core InputErrors with the code of the API on a 400', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidTaxId', message: 'Invalid tax id'}]}}]);
        await assert.rejects(bacenUserPermissionHolmes.create([{taxId: 'x'}], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.status, 400);
            assert.strictEqual(error.errors[0].code, 'invalidTaxId');
            return true;
        });
    });

    it('raises InternalServerError with status 500 on a 500', async () => {
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(bacenUserPermissionHolmes.create([{taxId: 'x'}], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('create failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(bacenUserPermissionHolmes.create([{taxId: 'x'}], {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
    });
});

describe('TestBacenUserPermissionHolmesRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/:id');
        fakeApi([{data: body}]);
        let holmes = await bacenUserPermissionHolmes.get(id, {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/' + id);
        assertSigned(user, requests[0]);
        assert.ok(holmes instanceof starkinfra.BacenUserPermissionHolmes);
        for (let [key, value] of Object.entries(body.holmes)) {
            assert.deepStrictEqual(holmes[key], value, key);
        }
        assert.deepStrictEqual(holmes.permissions, [
            {result: 'allowed', type: 'account'},
            {result: 'notAllowed', type: 'representative'},
        ]);
        assert.strictEqual(holmes.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(holmes.updated, '2022-01-01T00:00:02.000000+00:00');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/' + slug)}]);
        let entities = await collect(bacenUserPermissionHolmes.query({user: user, ...filters}));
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
        let [entities, cursor] = await bacenUserPermissionHolmes.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), [id]);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(bacenUserPermissionHolmes.get(id, {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(bacenUserPermissionHolmes.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(bacenUserPermissionHolmes.log.get('5718398139318272', {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});

describe('TestBacenUserPermissionHolmesLog', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get keeps the snapshot of the permission query as the API sent it', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/log/:id');
        fakeApi([{data: body}]);
        let log = await bacenUserPermissionHolmes.log.get('5718398139318272', {user: user});
        assert.strictEqual(requests[0].url, resourceUrl + '/log/5718398139318272');
        assert.strictEqual(log.id, body.log.id);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(log.holmes, body.log.holmes);
        assert.strictEqual(log.holmes.taxId, '012.345.678-90');
        assert.strictEqual(log.type, 'solved');
        assert.deepStrictEqual(log.errors, []);
        assert.strictEqual(log.created, '2022-01-01T00:00:02.000000+00:00');
    });

    it('a failed log keeps each error code and message', async () => {
        let body = fixture(slug, 'GET /v2/' + slug + '/log/:id');
        body.log.type = 'failed';
        body.log.errors = [{code: 'bacenUnavailable', message: 'The BCB did not answer'}];
        fakeApi([{data: body}]);
        let log = await bacenUserPermissionHolmes.log.get('5718398139318272', {user: user});
        assert.strictEqual(log.type, 'failed');
        assert.deepStrictEqual(log.errors, [{code: 'bacenUnavailable', message: 'The BCB did not answer'}]);
    });

    it('query and page send every filter', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/' + slug + '/log')}]);
        let logs = await collect(bacenUserPermissionHolmes.log.query({user: user, ...logFilters}));
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), expectedLogFilters);
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(logs[0].holmes.id, id);
        let body = fixture(slug, 'GET /v2/' + slug + '/log');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [page, cursor] = await bacenUserPermissionHolmes.log.page({cursor: 'abc', user: user, ...logFilters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedLogFilters]);
        assert.strictEqual(cursor, 'next');
        assert.strictEqual(page.length, 1);
    });
});
