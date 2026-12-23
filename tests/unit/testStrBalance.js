const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, collect} = require('./transport.js');

const slug = 'str-balance';
const resourceUrl = sandboxBase + slug;
const strBalance = starkinfra.strBalance;

describe('TestStrBalanceAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrBalance({})), ['id', 'amount', 'type', 'currency', 'updated']);
    });

    it('the constructor formats the updated datetime', () => {
        assert.strictEqual(new starkinfra.StrBalance({updated: new Date(Date.UTC(2022, 0, 1))}).updated, '2022-01-01T00:00:00.000+00:00');
    });

    it('has no create, get, page or log', () => {
        for (let name of ['create', 'get', 'page', 'log']) {
            assert.strictEqual(strBalance[name], undefined, name);
        }
        assert.deepStrictEqual(Object.keys(strBalance).sort(), ['StrBalance', 'query']);
    });
});

describe('TestStrBalanceRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('query yields every balance from a single request', async () => {
        let body = fixture(slug, 'GET /v2/str-balance');
        fakeApi([{data: body}]);
        let balances = await collect(strBalance.query({user: user}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(balances.map(balance => balance.type), ['settlement', 'electronic']);
        balances.forEach((balance, index) => {
            assert.ok(balance instanceof starkinfra.StrBalance);
            for (let [key, value] of Object.entries(body.balances[index])) {
                assert.deepStrictEqual(balance[key], value, key);
            }
            assert.strictEqual(balance.updated, '2022-01-01T00:00:00.000000+00:00');
            assert.strictEqual(typeof balance.amount, 'number');
        });
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(collect(strBalance.query({user: user})), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strBalance.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(collect(strBalance.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});
