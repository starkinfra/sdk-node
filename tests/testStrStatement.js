const assert = require('assert');
const zlib = require('zlib');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrStatement', function () {
    this.timeout(30000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let statements = [];
        for await (let statement of await starkinfra.strStatement.query({limit: 5})) {
            statements.push(statement);
        }
        assert(statements.length <= 5);
    });

    it('test_page', async () => {
        let [statements, cursor] = await starkinfra.strStatement.page({limit: 2});
        assert(statements.length <= 2);
    });

    it('test_get', async function () {
        let statements = [];
        for await (let statement of await starkinfra.strStatement.query({limit: 1})) {
            statements.push(statement);
        }
        if (statements.length === 0) {
            this.skip();
        }
        let statement = await starkinfra.strStatement.get(statements[0].id);
        assert(statement.id === statements[0].id);
    });

    it('test_create', async function () {
        if (process.env.STR_SANDBOX_WRITES !== '1') {
            this.skip();
        }
        // the previous UTC day, so both ends fall on one movement date in the past
        let day = new Date();
        day.setUTCDate(day.getUTCDate() - 1);
        let date = day.toISOString().slice(0, 10);
        let statement = await starkinfra.strStatement.create(new starkinfra.StrStatement({
            type: 'settlement',
            after: date + 'T00:00:00+00:00',
            before: date + 'T23:59:59+00:00',
        }));
        assert(statement.id);
        assert(statement.status === 'created');
    });

    it('test_csv_and_chunk', async function () {
        let successful = null;
        for await (let statement of await starkinfra.strStatement.query({limit: 20})) {
            if (statement.status === 'success' && statement.chunkCount > 0) {
                successful = statement;
                break;
            }
        }
        if (successful === null) {
            this.skip();
        }
        let csv = await starkinfra.strStatement.csv(successful.id);
        let chunk = await starkinfra.strStatement.chunk(successful.id, 1);
        for (let content of [csv, chunk]) {
            assert(Buffer.isBuffer(content));
            assert(content.length > 0);
            if (content[0] === 0x1f && content[1] === 0x8b) {
                zlib.gunzipSync(content);
            }
        }
    });
});
