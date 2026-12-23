const assert = require('assert');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrBacenPaymentRequest', function () {
    this.timeout(10000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let requests = [];
        for await (let request of await starkinfra.strBacenPaymentRequest.query({limit: 5})) {
            requests.push(request);
        }
        assert(requests.length <= 5);
    });

    it('test_page', async () => {
        let [requests, cursor] = await starkinfra.strBacenPaymentRequest.page({limit: 2});
        assert(requests.length <= 2);
    });

    it('test_get', async function () {
        let requests = [];
        for await (let request of await starkinfra.strBacenPaymentRequest.query({limit: 1})) {
            requests.push(request);
        }
        if (requests.length === 0) {
            this.skip();
        }
        let request = await starkinfra.strBacenPaymentRequest.get(requests[0].id);
        assert(request.id === requests[0].id);
    });
});
