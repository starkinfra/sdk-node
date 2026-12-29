const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, collect, queryOf, endpointOf} = require('./transport.js');

const slug = 'str-institution';
const operation = 'GET /v2/str-institution';
const resourceUrl = sandboxBase + slug;
const strInstitution = starkinfra.strInstitution;

describe('TestStrInstitutionAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrInstitution({})), ['code', 'ispb', 'name', 'fullName']);
    });

    it('has only query', () => {
        for (let name of ['create', 'get', 'page', 'log']) {
            assert.strictEqual(strInstitution[name], undefined, name);
        }
        assert.deepStrictEqual(Object.keys(strInstitution).sort(), ['StrInstitution', 'query']);
    });
});

describe('TestStrInstitutionRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('query sends the whole limit in one request', async () => {
        fakeApi([{data: fixture(slug, operation)}]);
        await collect(strInstitution.query({limit: 5000, user: user}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['limit', '5000']]);
        assertSigned(user, requests[0]);
    });

    it('query returns ten thousand institutions from one request and ignores the cursor', async () => {
        let body = fixture(slug, operation);
        let item = body.institutions[0];
        body.institutions = Array.from({length: 10000}, (_, index) => Object.assign({}, item, {ispb: String(10000000 + index)}));
        body.cursor = 'abc';
        fakeApi([{data: body}]);
        let institutions = await collect(strInstitution.query({limit: 10000, user: user}));
        assert.strictEqual(requests.length, 1);
        assert.deepStrictEqual(queryOf(requests[0]), [['limit', '10000']]);
        assert.strictEqual(institutions.length, 10000);
        assert.strictEqual(institutions[9999].ispb, '10009999');
    });

    it('query sends every filter', async () => {
        fakeApi([{data: fixture(slug, operation)}]);
        await collect(strInstitution.query({
            limit: 10000,
            codes: ['341', '237'],
            ispbs: ['60701190', '60746948'],
            search: 'itau unibanco',
            user: user,
        }));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(
            requests[0].url,
            resourceUrl + '?limit=10000&codes=341%2C237&ispbs=60701190%2C60746948&search=itau%20unibanco'
        );
        assert.deepStrictEqual(queryOf(requests[0]), [
            ['limit', '10000'],
            ['codes', '341,237'],
            ['ispbs', '60701190,60746948'],
            ['search', 'itau unibanco'],
        ]);
    });

    it('query sends nothing until iteration', async () => {
        fakeApi([{data: fixture(slug, operation)}]);
        let institutions = strInstitution.query({user: user});
        await new Promise(resolve => setImmediate(resolve));
        assert.strictEqual(requests.length, 0);
        await institutions.next();
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].url, resourceUrl);
    });

    it('query parses every documented attribute', async () => {
        let body = fixture(slug, operation);
        fakeApi([{data: body}]);
        let institutions = await collect(strInstitution.query({user: user}));
        assert.strictEqual(institutions.length, body.institutions.length);
        institutions.forEach((institution, index) => {
            assert.ok(institution instanceof starkinfra.StrInstitution);
            for (let [key, value] of Object.entries(body.institutions[index])) {
                assert.deepStrictEqual(institution[key], value, key);
            }
        });
    });

    it('query keeps an empty code', async () => {
        let body = fixture(slug, operation);
        body.institutions = [Object.assign({}, body.institutions[0], {code: ''})];
        fakeApi([{data: body}]);
        let institutions = await collect(strInstitution.query({user: user}));
        assert.strictEqual(institutions[0].code, '');
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(collect(strInstitution.query({user: user})), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strInstitution.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(collect(strInstitution.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});
