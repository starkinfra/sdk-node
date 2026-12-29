const assert = require('assert');
const zlib = require('zlib');
const starkinfra = require('../../index.js');
const starkcoreError = require('starkcore/starkcore/error.js');
const {fakeApi, restoreApi, exampleUser, fixture, requests, assertSigned, sandboxBase, queryOf, endpointOf, collect} = require('./transport.js');

const slug = 'str-statement';
const resourceUrl = sandboxBase + slug;
const strStatement = starkinfra.strStatement;
const id = '9902000000000001';

const jsonBuffer = (body) => Buffer.from(JSON.stringify(body));

describe('TestStrStatementAttributes', function () {
    it('the resource keeps the documented attributes in order', () => {
        assert.deepStrictEqual(Object.keys(new starkinfra.StrStatement({})), [
            'id',
            'type',
            'after',
            'before',
            'status',
            'initialBalance',
            'finalBalance',
            'transactionCount',
            'chunkCount',
            'created',
            'updated',
        ]);
    });

    it('exports the documented functions and no log', () => {
        assert.strictEqual(strStatement.log, undefined);
        assert.deepStrictEqual(
            Object.keys(strStatement).sort(),
            ['StrStatement', 'chunk', 'create', 'csv', 'get', 'page', 'query'],
        );
    });

    it('the constructor formats the window and the datetimes', () => {
        let statement = new starkinfra.StrStatement({
            type: 'settlement',
            after: new Date(Date.UTC(2022, 0, 1)),
            before: '2022-01-01T23:59:59+00:00',
            created: new Date(Date.UTC(2022, 0, 1)),
            updated: new Date(Date.UTC(2022, 0, 1, 0, 0, 2)),
        });
        assert.strictEqual(statement.after, '2022-01-01T00:00:00.000+00:00');
        assert.strictEqual(statement.before, '2022-01-01T23:59:59+00:00');
        assert.strictEqual(statement.created, '2022-01-01T00:00:00.000+00:00');
        assert.strictEqual(statement.updated, '2022-01-01T00:00:02.000+00:00');
    });
});

describe('TestStrStatementCreate', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('create sends the statement as given', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-statement/:id')}]);
        let fetched = await strStatement.get(id, {user: user});
        restoreApi();
        let cases = [
            ['a fetched statement goes with its return-only fields', fetched, {
                id: id,
                type: 'settlement',
                after: '2022-01-01T00:00:00+00:00',
                before: '2022-01-01T23:59:59+00:00',
                status: 'success',
                initialBalance: 199998765432,
                finalBalance: 200003838226,
                transactionCount: 1428,
                chunkCount: 3,
                created: '2022-01-01T00:00:00.000000+00:00',
                updated: '2022-01-01T00:00:02.000000+00:00',
            }],
            ['a plain object with an unknown key reaches the API',
                {type: 'settlement', after: '2022-01-01T00:00:00+00:00', before: '2022-01-01T23:59:59+00:00', unknownKey: 1},
                {type: 'settlement', after: '2022-01-01T00:00:00+00:00', before: '2022-01-01T23:59:59+00:00', unknownKey: 1}],
            ['a string window goes unchanged',
                new starkinfra.StrStatement({type: 'electronic', after: '2022-01-01T00:00:00-03:00', before: '2022-01-01T23:59:59.123456+00:00'}),
                {type: 'electronic', after: '2022-01-01T00:00:00-03:00', before: '2022-01-01T23:59:59.123456+00:00'}],
        ];
        for (let [name, statement, expected] of cases) {
            fakeApi([{data: fixture(slug, 'POST /v2/str-statement')}]);
            let created = await strStatement.create(statement, {user: user});
            assert.deepStrictEqual(JSON.parse(requests[0].data), expected, name);
            assert.strictEqual(requests[0].method.toUpperCase(), 'POST', name);
            assert.strictEqual(requests[0].url, resourceUrl, name);
            assertSigned(user, requests[0]);
            assert.ok(created instanceof starkinfra.StrStatement, name);
            assert.strictEqual(created.id, id, name);
            assert.strictEqual(created.status, 'created', name);
            restoreApi();
        }
    });

    it('the window is sent as the Core formats it', async () => {
        let start = new Date(Date.UTC(2022, 0, 1, 0, 0, 0));
        let end = new Date(Date.UTC(2022, 0, 1, 23, 59, 59));
        let cases = [
            ['a Date in a StrStatement', new starkinfra.StrStatement({type: 'settlement', after: start, before: end}),
                '{"type":"settlement","after":"2022-01-01T00:00:00.000+00:00","before":"2022-01-01T23:59:59.000+00:00"}'],
            ['a Date in a plain object', {type: 'settlement', after: start, before: end},
                '{"type":"settlement","after":"2022-01-01T00:00:00.000Z","before":"2022-01-01T23:59:59.000Z"}'],
            ['a string', {type: 'settlement', after: '2022-01-01T00:00:00+00:00', before: '2022-01-01T23:59:59+00:00'},
                '{"type":"settlement","after":"2022-01-01T00:00:00+00:00","before":"2022-01-01T23:59:59+00:00"}'],
        ];
        for (let [name, statement, expected] of cases) {
            fakeApi([{data: fixture(slug, 'POST /v2/str-statement')}]);
            await strStatement.create(statement, {user: user});
            assert.strictEqual(requests[0].data, expected, name);
            restoreApi();
        }
    });

    it('create leaves the window rules to the API', async () => {
        let windows = [
            ['two movement dates', new Date(Date.UTC(2022, 0, 1)), new Date(Date.UTC(2022, 0, 2, 12)),
                {type: 'settlement', after: '2022-01-01T00:00:00.000+00:00', before: '2022-01-02T12:00:00.000+00:00'}],
            ['missing window', undefined, undefined, {type: 'settlement'}],
            ['a window in the future', '2999-01-01T00:00:00+00:00', '2999-01-01T23:59:59+00:00',
                {type: 'settlement', after: '2999-01-01T00:00:00+00:00', before: '2999-01-01T23:59:59+00:00'}],
        ];
        for (let [name, after, before, expected] of windows) {
            fakeApi([{status: 400, data: {errors: [{code: 'apiErrorCode', message: 'message from the API'}]}}]);
            let statement = new starkinfra.StrStatement({type: 'settlement', after: after, before: before});
            await assert.rejects(strStatement.create(statement, {user: user}), error => {
                assert.ok(error instanceof starkcoreError.InputErrors, name);
                assert.strictEqual(error.status, 400, name);
                assert.strictEqual(error.errors[0].code, 'apiErrorCode', name);
                return true;
            });
            assert.strictEqual(requests.length, 1, name);
            assert.deepStrictEqual(JSON.parse(requests[0].data), expected, name);
            restoreApi();
        }
    });

    it('create failures are not input errors', async () => {
        let statement = new starkinfra.StrStatement({type: 'settlement', after: '2022-01-01T00:00:00+00:00', before: '2022-01-01T23:59:59+00:00'});
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strStatement.create(statement, {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(strStatement.create(statement, {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });
});

describe('TestStrStatementRead', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('get parses every documented attribute', async () => {
        let body = fixture(slug, 'GET /v2/str-statement/:id');
        fakeApi([{data: body}]);
        let statement = await strStatement.get(id, {user: user});
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(requests[0].url, resourceUrl + '/' + id);
        assertSigned(user, requests[0]);
        assert.ok(statement instanceof starkinfra.StrStatement);
        for (let [key, value] of Object.entries(body.statement)) {
            assert.deepStrictEqual(statement[key], value, key);
        }
        for (let key of ['initialBalance', 'finalBalance', 'transactionCount', 'chunkCount']) {
            assert.strictEqual(typeof statement[key], 'number', key);
        }
    });

    it('get keeps the balances null until the statement is filled', async () => {
        fakeApi([{data: fixture(slug, 'POST /v2/str-statement')}]);
        let statement = await strStatement.get(id, {user: user});
        assert.strictEqual(statement.initialBalance, null);
        assert.strictEqual(statement.finalBalance, null);
        assert.strictEqual(statement.status, 'created');
    });

    it('query sends the limit and yields entities', async () => {
        fakeApi([{data: fixture(slug, 'GET /v2/str-statement')}]);
        let entities = await collect(strStatement.query({user: user, limit: 10}));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['limit', '10']]);
        assertSigned(user, requests[0]);
        assert.deepStrictEqual(entities.map(entity => entity.id), [id]);
    });

    it('page sends the cursor and the limit, and returns the next cursor', async () => {
        let body = fixture(slug, 'GET /v2/str-statement');
        body.cursor = 'next';
        fakeApi([{data: body}]);
        let [entities, cursor] = await strStatement.page({cursor: 'abc', limit: 10, user: user});
        assert.strictEqual(endpointOf(requests[0]), resourceUrl);
        assert.deepStrictEqual(queryOf(requests[0]), [['cursor', 'abc'], ['limit', '10']]);
        assert.strictEqual(cursor, 'next');
        assert.deepStrictEqual(entities.map(entity => entity.id), [id]);
    });

    it('read failures are not input errors', async () => {
        for (let failure of [{networkError: true}, {status: 502, data: {}}, {status: 503, data: {}}]) {
            fakeApi([failure]);
            await assert.rejects(strStatement.get(id, {user: user}), error => {
                assert.ok(!(error instanceof starkcoreError.InputErrors));
                assert.notStrictEqual(error.status, 400);
                assert.strictEqual(error.isAxiosError, true);
                assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                return true;
            });
        }
        fakeApi([{status: 500, data: {}}]);
        await assert.rejects(collect(strStatement.query({user: user})), error => {
            assert.ok(error instanceof starkcoreError.InternalServerError);
            assert.strictEqual(error.status, 500);
            return true;
        });
    });

    it('a 400 on a read carries the code of the API', async () => {
        fakeApi([{status: 400, data: {errors: [{code: 'invalidPermission', message: 'Permission denied'}]}}]);
        await assert.rejects(strStatement.get(id, {user: user}), error => {
            assert.ok(error instanceof starkcoreError.InputErrors);
            assert.strictEqual(error.errors[0].code, 'invalidPermission');
            return true;
        });
    });
});

describe('TestStrStatementDownload', function () {
    let user;
    let csv = Buffer.from('id,amount\n1,100\n2,250\n');
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    const downloads = (number) => [
        ['csv', () => strStatement.csv(id, {user: user}), resourceUrl + '/' + id + '/csv'],
        ['chunk', () => strStatement.chunk(id, number, {user: user}), resourceUrl + '/' + id + '/chunk/' + number],
    ];

    it('csv and chunk return the bytes unchanged', async () => {
        let gzipped = zlib.gzipSync(csv);
        assert.deepStrictEqual([...gzipped.subarray(0, 2)], [0x1f, 0x8b]);
        for (let body of [gzipped, csv]) {
            for (let [name, download, url] of downloads(2)) {
                fakeApi([{data: body}]);
                let content = await download();
                assert.ok(Buffer.isBuffer(content), name);
                assert.ok(content.equals(body), name);
                assert.strictEqual(requests[0].method.toUpperCase(), 'GET', name);
                assert.strictEqual(requests[0].url, url, name);
                assert.strictEqual(requests[0].responseType, 'arraybuffer', name);
                assertSigned(user, requests[0]);
                restoreApi();
            }
        }
    });

    it('csv and chunk failures', async () => {
        let cases = [
            ['a statement not ready', 400, 'invalidStatus'],
            ['a chunk out of range', 400, 'invalidChunk'],
            ['an unknown statement', 404, 'notFound'],
        ];
        for (let [, download] of downloads(99)) {
            for (let [name, status, code] of cases) {
                fakeApi([{status: status, data: jsonBuffer({errors: [{code: code, message: 'message from the API'}]})}]);
                await assert.rejects(download(), error => {
                    assert.ok(error instanceof starkcoreError.InputErrors, name);
                    assert.strictEqual(error.status, status, name);
                    assert.strictEqual(error.errors[0].code, code, name);
                    return true;
                });
                restoreApi();
            }
            fakeApi([{status: 500, data: Buffer.from('Internal Server Error')}]);
            await assert.rejects(download(), error => {
                assert.ok(error instanceof starkcoreError.InternalServerError);
                assert.strictEqual(error.status, 500);
                return true;
            });
            restoreApi();
        }
    });

    it('csv and chunk failures other than 400, 404 and 500 arrive as the raw AxiosError', async () => {
        let failures = [
            {networkError: true},
            {status: 401, data: Buffer.from('')},
            {status: 502, data: Buffer.from('')},
            {status: 503, data: Buffer.from('')},
        ];
        for (let [, download] of downloads(1)) {
            for (let failure of failures) {
                fakeApi([failure]);
                await assert.rejects(download(), error => {
                    assert.ok(!(error instanceof starkcoreError.InputErrors));
                    assert.notStrictEqual(error.status, 400);
                    assert.strictEqual(error.isAxiosError, true);
                    assert.strictEqual(error.response === undefined ? undefined : error.response.status, failure.status);
                    return true;
                });
                restoreApi();
            }
        }
    });

    it('a 400 or 404 without a usable errors list makes the Core throw without a status', async () => {
        for (let [, download] of downloads(1)) {
            for (let status of [400, 404]) {
                fakeApi([{status: status, data: Buffer.from('<html>Bad Request</html>')}]);
                await assert.rejects(download(), SyntaxError);
                restoreApi();
                fakeApi([{status: status, data: jsonBuffer({message: 'not found'})}]);
                await assert.rejects(download(), error => {
                    assert.ok(error instanceof TypeError);
                    assert.strictEqual(error.status, undefined);
                    return true;
                });
                restoreApi();
            }
        }
    });
});
