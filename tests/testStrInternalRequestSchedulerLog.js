const assert = require('assert');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrInternalRequestSchedulerLog', function () {
    this.timeout(10000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let logs = [];
        for await (let log of await starkinfra.strInternalRequestScheduler.log.query({limit: 5})) {
            logs.push(log);
        }
        assert(logs.length <= 5);
    });

    it('test_page', async () => {
        let [logs, cursor] = await starkinfra.strInternalRequestScheduler.log.page({limit: 2});
        assert(logs.length <= 2);
    });

    it('test_get', async function () {
        let logs = [];
        for await (let log of await starkinfra.strInternalRequestScheduler.log.query({limit: 1})) {
            logs.push(log);
        }
        if (logs.length === 0) {
            this.skip();
        }
        let log = await starkinfra.strInternalRequestScheduler.log.get(logs[0].id);
        assert(log.id === logs[0].id);
    });
});
