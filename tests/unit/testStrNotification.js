const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-notification';
const resourceUrl = sandboxBase + slug;
const strNotification = starkinfra.strNotification;

// ids and types go to the query string joined by comma, and a Date becomes YYYY-MM-DD in the local time zone.
const filters = {
    limit: 10,
    after: new Date(2022, 0, 1),
    before: new Date(2022, 0, 2),
    ids: ['1', '2'],
    referenceDate: new Date(2022, 0, 1),
    types: ['strOpen', 'strClose'],
};

const expectedFilters = [
    ['limit', '10'],
    ['after', '2022-01-01'],
    ['before', '2022-01-02'],
    ['ids', '1,2'],
    ['referenceDate', '2022-01-01'],
    ['types', 'strOpen,strClose'],
];

describe('TestStrNotificationAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrNotification({})), [
            'id',
            'bankCode',
            'type',
            'description',
            'metadata',
            'referenceDate',
            'created',
            'updated',
        ]);
    });

    it('has no create and no log', () => {
        for (let name of ['create', 'log']) {
            assert.strictEqual(strNotification[name], undefined, name);
        }
        assert.deepStrictEqual(Object.keys(strNotification).sort(), ['StrNotification', 'get', 'page', 'query']);
    });
});

describe('TestStrNotificationRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/str-notification/:id');
        fakeApi([{data: body}]);
        let notification = await strNotification.get('4644337115725824', {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/4644337115725824');
        assertSigned(user, requests[0]);
        assert.ok(notification instanceof starkinfra.StrNotification);
        for (let [key, value] of Object.entries(body.notification)) {
            assert.deepStrictEqual(notification[key], value, key);
        }
        assert.deepStrictEqual(notification.metadata, {});
        assert.strictEqual(notification.referenceDate, '2022-01-01');
        assert.strictEqual(notification.created, '2022-01-01T00:00:00.000000+00:00');
        assert.strictEqual(notification.updated, '2022-01-01T00:00:00.000000+00:00');
    });

    it('the constructor formats dates and datetimes', () => {
        let notification = new starkinfra.StrNotification({
            referenceDate: new Date(2022, 0, 1),
            created: new Date(Date.UTC(2022, 0, 1)),
            updated: new Date(Date.UTC(2022, 0, 1)),
        });
        assert.strictEqual(notification.referenceDate, '2022-01-01');
        assert.strictEqual(notification.created, '2022-01-01T00:00:00.000+00:00');
        assert.strictEqual(notification.updated, '2022-01-01T00:00:00.000+00:00');
    });

    it('query sends every filter in camelCase and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-notification')}]);
        let entities = await collect(strNotification.query({user: user, ...filters}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), expectedFilters);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), ['4644337115725824']);
    });

    it('page sends every filter and the cursor, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/str-notification');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strNotification.page({cursor: 'abc', user: user, ...filters});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ...expectedFilters]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), ['4644337115725824']);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strNotification.get('4644337115725824', {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strNotification.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(strNotification.get('4644337115725824', {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});
