const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-judicial-request';
const resourceUrl = sandboxBase + slug;
const strJudicialRequest = starkinfra.strJudicialRequest;

const requiredFields = {
    amount: 3200000,
    externalId: 'my-judicial-1',
    reconciliationId: '0001234567890',
    senderName: 'Jamie Lannister',
    senderTaxId: '012.345.678-90',
    receiverBankCode: '001',
};

const optionalFields = {
    senderAccountNumber: '76543-8',
    senderBranchCode: '1234',
    senderAccountType: 'checking',
    description: 'Court order 0001234',
    tags: ['court-order'],
};

// ids and tags go to the query string joined by comma, and a Date becomes YYYY-MM-DD in the local time zone.
const filters = {
    limit: 10,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    status: ['success'],
    ids: ['1', '2'],
    endToEndIds: ['E1'],
    externalIds: ['x'],
    tags: ['t'],
};

const expectedFilters = [
    ['limit', '10'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['status', 'success'],
    ['ids', '1,2'],
    ['endToEndIds', 'E1'],
    ['externalIds', 'x'],
    ['tags', 't'],
];

const logFilters = {
    limit: 5,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    types: ['success'],
    requestIds: ['1', '2'],
};

const expectedLogFilters = [
    ['limit', '5'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['types', 'success'],
    ['requestIds', '1,2'],
];

describe('TestStrJudicialRequestAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrJudicialRequest({})), [
        'id',
        'amount',
        'externalId',
        'reconciliationId',
        'senderName',
        'senderTaxId',
        'receiverBankCode',
        'senderAccountNumber',
        'senderBranchCode',
        'senderAccountType',
        'description',
        'tags',
        'status',
        'senderBankCode',
        'bacenId',
        'endToEndId',
        'flow',
        'bankCode',
        'created',
        'updated',
        ]);
    });

    it('the log keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new (require('../../sdk/strJudicialRequest/log/log.js').Log)({})), ['id', 'request', 'type', 'errors', 'created']);
    });
});

describe('TestStrJudicialRequestCreate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('sends the batch envelope, signed, to the infra sandbox', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-judicial-request')}]);
        let request = new starkinfra.StrJudicialRequest({...requiredFields, ...optionalFields});
        let created = await strJudicialRequest.create([request], {user: user});
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'POST');
        assert.strictEqual(requests[0].url, resourceUrl);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(JSON.parse(requests[0].data), {requests: [{
            ...requiredFields,
            ...optionalFields,
        }]});
        assert.strictEqual(created.length, 1);
        assert.ok(created[0] instanceof starkinfra.StrJudicialRequest);
        assert.strictEqual(created[0].status, 'created');
    });

    it('sends every entity of a batch and omits the optional fields left out', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-judicial-request')}]);
        let batch = [
            new starkinfra.StrJudicialRequest(requiredFields),
            new starkinfra.StrJudicialRequest({...requiredFields, externalId: 'my-judicial-2'}),
        ];
        await strJudicialRequest.create(batch, {user: user});
        let sent = JSON.parse(requests[0].data).requests;
        assert.deepStrictEqual(sent.map(entity => entity.externalId), ['my-judicial-1', 'my-judicial-2']);
        assert.deepStrictEqual(sent[0], requiredFields);
    });

    it('sends the amount as it arrives', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-judicial-request')}]);
        await strJudicialRequest.create([new starkinfra.StrJudicialRequest({...requiredFields, amount: 1500.5})], {user: user});
        assert.strictEqual(JSON.parse(requests[0].data).requests[0].amount, 1500.5);
    });

    it('raises the Core InputErrors with the code of the API on a 400', async () => {
        let body = {errors: [{code: 'repeatedExternalId', message: 'External id already used'}]};
        fakeApi([{status: 400, data: body}]);
        let entity = new starkinfra.StrJudicialRequest(requiredFields);
        await assert.rejects(strJudicialRequest.create([entity], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.status, 400);
            assert.strictEqual(error.errors[0].code, 'repeatedExternalId');
            return true;
        });
    });

    it('raises InternalServerError with status 500 on a 500', async () => {
        fakeApi([{status: 500, data: {}}]);
        let entity = new starkinfra.StrJudicialRequest(requiredFields);
        await assert.rejects(strJudicialRequest.create([entity], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('create failures are not input errors', async () => {
        let entity = new starkinfra.StrJudicialRequest(requiredFields);
        let failures = [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}];
        for (let failure of failures) {
            fakeApi([failure]);
            await assert.rejects(strJudicialRequest.create([entity], {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
    });
});

describe('TestStrJudicialRequestRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/str-judicial-request/:id');
        fakeApi([{data: body}]);
        let request = await strJudicialRequest.get('4520103478542336', {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/4520103478542336');
        assertSigned(user, requests[0]);
        assert.ok(request instanceof starkinfra.StrJudicialRequest);
        for (let [key, value] of Object.entries(body.request)) {
            assert.deepStrictEqual(request[key], value, key);
        }
        assert.strictEqual(request.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(request.updated, '2022-01-01T00:00:02.000000+00:00');
        assert.strictEqual(typeof request.amount, 'number');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-judicial-request')}]);
        let entities = await collect(strJudicialRequest.query({user: user, ...filters}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), expectedFilters);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), ['4520103478542336']);
    });

    it('page sends every filter and the cursor, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/str-judicial-request');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strJudicialRequest.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), ['4520103478542336']);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strJudicialRequest.get('4520103478542336', {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strJudicialRequest.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(strJudicialRequest.log.get('5718398139318272', {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});

describe('TestStrJudicialRequestLog', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get keeps the snapshot of the request as the API sent it', async () => {
        let body = fixture(slug, 'GET /v2/str-judicial-request/log/:id');
        fakeApi([{data: body}]);
        let log = await strJudicialRequest.log.get('5718398139318272', {user: user});
        assert.strictEqual(requests[0].url, resourceUrl + '/log/5718398139318272');
        assert.strictEqual(log.id, body.log.id);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(log.request, body.log.request);
        assert.strictEqual(log.request.externalId, 'my-judicial-1');
        assert.strictEqual(log.type, 'success');
        assert.deepStrictEqual(log.errors, []);
        assert.strictEqual(log.created, '2022-01-01T00:00:02.000000+00:00');
    });

    it('a failed log keeps each error code and message', async () => {
        let body = fixture(slug, 'GET /v2/str-judicial-request/log/:id');
        body.log.type = 'failed';
        body.log.errors = [{code: 'invalidAccountNumber', message: 'Account number does not exist'}];
        fakeApi([{data: body}]);
        let log = await strJudicialRequest.log.get('5718398139318272', {user: user});
        assert.strictEqual(log.type, 'failed');
        assert.deepStrictEqual(log.errors, [{code: 'invalidAccountNumber', message: 'Account number does not exist'}]);
    });

    it('query and page send every filter', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-judicial-request/log')}]);
        let logs = await collect(strJudicialRequest.log.query({user: user, ...logFilters}));
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), expectedLogFilters);
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(logs[0].request.externalId, 'my-judicial-1');
        let body = fixture(slug, 'GET /v2/str-judicial-request/log');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [page, cursor] = await strJudicialRequest.log.page({cursor: 'abc', user: user, ...logFilters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedLogFilters]);
        assert.strictEqual(cursor, 'next');
        assert.strictEqual(page.length, 1);
    });
});
