const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-bacen-payment';
const resourceUrl = sandboxBase + slug;
const strBacenPayment = starkinfra.strBacenPayment;

const requiredFields = {
    amount: 12050,
    originalEndToEndId: 'SLB20220101000000007',
    externalId: 'my-bacen-payment-1',
};

const optionalFields = {
    description: 'STR fee',
    tags: ['fees'],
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
    paymentIds: ['1', '2'],
};

const expectedLogFilters = [
    ['limit', '5'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['types', 'success'],
    ['paymentIds', '1,2'],
];

describe('TestStrBacenPaymentAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrBacenPayment({})), [
            'id',
            'amount',
            'originalEndToEndId',
            'externalId',
            'description',
            'tags',
            'bacenId',
            'endToEndId',
            'status',
            'created',
            'updated',
        ]);
    });

    it('the log keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new (require('../../sdk/strBacenPayment/log/log.js').Log)({})), ['id', 'payment', 'type', 'errors', 'created']);
    });
});

describe('TestStrBacenPaymentCreate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('sends the batch envelope, signed, to the infra sandbox', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-bacen-payment')}]);
        let payment = new starkinfra.StrBacenPayment({...requiredFields, ...optionalFields});
        let created = await strBacenPayment.create([payment], {user: user});
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'POST');
        assert.strictEqual(requests[0].url, resourceUrl);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(JSON.parse(requests[0].data), {payments: [{
            ...requiredFields,
            ...optionalFields,
        }]});
        assert.strictEqual(created.length, 1);
        assert.ok(created[0] instanceof starkinfra.StrBacenPayment);
        assert.strictEqual(created[0].status, 'created');
    });

    it('sends every entity of a batch and omits the optional fields left out', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-bacen-payment')}]);
        let batch = [
            new starkinfra.StrBacenPayment(requiredFields),
            new starkinfra.StrBacenPayment({...requiredFields, externalId: 'my-bacen-payment-2'}),
        ];
        await strBacenPayment.create(batch, {user: user});
        let sent = JSON.parse(requests[0].data).payments;
        assert.deepStrictEqual(sent.map(entity => entity.externalId), ['my-bacen-payment-1', 'my-bacen-payment-2']);
        assert.deepStrictEqual(sent[0], requiredFields);
    });

    it('sends the amount as it arrives', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-bacen-payment')}]);
        await strBacenPayment.create([new starkinfra.StrBacenPayment({...requiredFields, amount: 1500.5})], {user: user});
        assert.strictEqual(JSON.parse(requests[0].data).payments[0].amount, 1500.5);
    });

    it('raises the Core InputErrors with the code of the API on a 400', async () => {
        let body = {errors: [{code: 'repeatedExternalId', message: 'External id already used'}]};
        fakeApi([{status: 400, data: body}]);
        let entity = new starkinfra.StrBacenPayment(requiredFields);
        await assert.rejects(strBacenPayment.create([entity], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.status, 400);
            assert.strictEqual(error.errors[0].code, 'repeatedExternalId');
            return true;
        });
    });

    it('raises InternalServerError with status 500 on a 500', async () => {
        fakeApi([{status: 500, data: {}}]);
        let entity = new starkinfra.StrBacenPayment(requiredFields);
        await assert.rejects(strBacenPayment.create([entity], {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('create failures are not input errors', async () => {
        let entity = new starkinfra.StrBacenPayment(requiredFields);
        let failures = [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}];
        for (let failure of failures) {
            fakeApi([failure]);
            await assert.rejects(strBacenPayment.create([entity], {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
    });
});

describe('TestStrBacenPaymentRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment/:id');
        fakeApi([{data: body}]);
        let payment = await strBacenPayment.get('6755684520968192', {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/6755684520968192');
        assertSigned(user, requests[0]);
        assert.ok(payment instanceof starkinfra.StrBacenPayment);
        for (let [key, value] of Object.entries(body.payment)) {
            assert.deepStrictEqual(payment[key], value, key);
        }
        assert.strictEqual(payment.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(payment.updated, '2022-01-01T00:00:02.000000+00:00');
        assert.strictEqual(typeof payment.amount, 'number');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-bacen-payment')}]);
        let entities = await collect(strBacenPayment.query({user: user, ...filters}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), expectedFilters);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), ['6755684520968192']);
    });

    it('page sends every filter and the cursor, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strBacenPayment.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), ['6755684520968192']);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strBacenPayment.get('6755684520968192', {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strBacenPayment.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(strBacenPayment.log.get('5718398139318272', {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});

describe('TestStrBacenPaymentLog', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get keeps the snapshot of the payment as the API sent it', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment/log/:id');
        fakeApi([{data: body}]);
        let log = await strBacenPayment.log.get('5718398139318272', {user: user});
        assert.strictEqual(requests[0].url, resourceUrl + '/log/5718398139318272');
        assert.strictEqual(log.id, body.log.id);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(log.payment, body.log.payment);
        assert.strictEqual(log.payment.externalId, 'my-bacen-payment-1');
        assert.strictEqual(log.type, 'success');
        assert.deepStrictEqual(log.errors, []);
        assert.strictEqual(log.created, '2022-01-01T00:00:02.000000+00:00');
    });

    it('a failed log keeps each error code and message', async () => {
        let body = fixture(slug, 'GET /v2/str-bacen-payment/log/:id');
        body.log.type = 'failed';
        body.log.errors = [{code: 'invalidAccountNumber', message: 'Account number does not exist'}];
        fakeApi([{data: body}]);
        let log = await strBacenPayment.log.get('5718398139318272', {user: user});
        assert.strictEqual(log.type, 'failed');
        assert.deepStrictEqual(log.errors, [{code: 'invalidAccountNumber', message: 'Account number does not exist'}]);
    });

    it('query and page send every filter', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-bacen-payment/log')}]);
        let logs = await collect(strBacenPayment.log.query({user: user, ...logFilters}));
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), expectedLogFilters);
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(logs[0].payment.externalId, 'my-bacen-payment-1');
        let body = fixture(slug, 'GET /v2/str-bacen-payment/log');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [page, cursor] = await strBacenPayment.log.page({cursor: 'abc', user: user, ...logFilters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl + '/log');
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedLogFilters]);
        assert.strictEqual(cursor, 'next');
        assert.strictEqual(page.length, 1);
    });
});
