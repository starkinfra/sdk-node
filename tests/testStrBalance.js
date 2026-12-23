const assert = require('assert');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrBalance', function () {
    this.timeout(10000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let balances = [];
        for await (let balance of await starkinfra.strBalance.query()) {
            balances.push(balance);
        }
        assert(balances.length >= 1);
        for (let balance of balances) {
            assert(balance.type);
        }
    });
});
