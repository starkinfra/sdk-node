const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-bacen-payment-request';
const resourceUrl = sandboxBase + slug;
const strBacenPaymentRequest = starkinfra.strBacenPaymentRequest;

// ids and tags go to the query string joined by comma, and a Date becomes YYYY-MM-DD in the local time zone.
const filters = {
    limit: 10,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    status: ['created'],
    ids: ['1', '2'],
    endToEndIds: ['E1'],
};

const expectedFilters = [
    ['limit', '10'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['status', 'created'],
    ['ids', '1,2'],
    ['endToEndIds', 'E1'],
];

const logFilters = {
    limit: 5,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    types: ['created'],
    requestIds: ['1', '2'],
};

const expectedLogFilters = [
    ['limit', '5'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['types', 'created'],
    ['requestIds', '1,2'],
];

describe('TestStrBacenPaymentRequestAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrBacenPaymentRequest({})), [
            'id',
            'amount',
            'bacenId',
            'endToEndId',
            'referenceId',
            'referenceTaxId',
            'due',
            'description',
            'reason',
            'accountNumber',
            'accountType',
            'branchCode',
            'bankCode',
            'taxId',
            'status',
            'created',
            'updated',
        ]);
    });

    it('has no create', () => {
        assert.strictEqual(starkinfra.strBacenPaymentRequest.create, undefined);
        assert.strictEqual(require('../../sdk/strBacenPaymentRequest/strBacenPaymentRequest.js').create, undefined);
    });

    it('the log keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new (require('../../sdk/strBacenPaymentRequest/log/log.js').Log)({})), ['id', 'request', 'type', 'errors', 'created']);
    });
});

describe('TestStrBacenPaymentRequestRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment-request/:id');
        fakeApi([{data: body}]);
        let request = await strBacenPaymentRequest.get('5981626624917504', {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/5981626624917504');
        assertSigned(user, requests[0]);
        assert.ok(request instanceof starkinfra.StrBacenPaymentRequest);
        for (let [key, value] of Object.entries(body.request)) {
            assert.deepStrictEqual(request[key], value, key);
        }
        assert.strictEqual(request.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(request.updated, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(request.due, '2022-01-10T23:59:59.999999+00:00');
        assert.strictEqual(typeof request.amount, 'number');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-bacen-payment-request')}]);
        let entities = await collect(strBacenPaymentRequest.query({user: user, ...filters}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), expectedFilters);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), ['5981626624917504']);
    });

    it('page sends every filter and the cursor, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment-request');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strBacenPaymentRequest.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), ['5981626624917504']);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strBacenPaymentRequest.get('5981626624917504', {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strBacenPaymentRequest.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(strBacenPaymentRequest.log.get('5718398139318272', {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});

describe('TestStrBacenPaymentRequestLog', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get keeps the snapshot of the request as the API sent it', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment-request/log/:id');
        fakeApi([{data: body}]);
        let log = await strBacenPaymentRequest.log.get('5718398139318272', {user: user});
        assert.strictEqual(requests[0].url, resourceUrl + '/log/5718398139318272');
        assert.strictEqual(log.id, body.log.id);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(log.request, body.log.request);
        assert.strictEqual(log.request.endToEndId, 'SLB20220101000000007');
        assert.strictEqual(log.type, 'created');
        assert.deepStrictEqual(log.errors, []);
        assert.strictEqual(log.created, '2022-01-01T00:00:02.000000+00:00');
    });

    it('a log with errors keeps each error code and message', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment-request/log/:id');
        body.log.type = 'canceled';
        body.log.errors = [{code: 'invalidAccountNumber', message: 'Account number does not exist'}];
        fakeApi([{data: body}]);
        let log = await strBacenPaymentRequest.log.get('5718398139318272', {user: user});
        assert.strictEqual(log.type, 'canceled');
        assert.deepStrictEqual(log.errors, [{code: 'invalidAccountNumber', message: 'Account number does not exist'}]);
    });

    it('query and page send every filter', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-bacen-payment-request/log')}]);
        let logs = await collect(strBacenPaymentRequest.log.query({user: user, ...logFilters}));
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), expectedLogFilters);
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(logs[0].request.endToEndId, 'SLB20220101000000007');
        let body = fixture(slug, 'GET /v2/str-bacen-payment-request/log');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [page, cursor] = await strBacenPaymentRequest.log.page({cursor: 'abc', user: user, ...logFilters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedLogFilters]);
        assert.strictEqual(cursor, 'next');
        assert.strictEqual(page.length, 1);
    });
});
