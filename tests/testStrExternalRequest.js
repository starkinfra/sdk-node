const assert = require('assert');
const starkinfra = require('../index.js');
const uniqueId = require('./utils/uniqueId.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrExternalRequest', function () {
    this.timeout(10000);
    let bankCode;

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        const user = require('./utils/user');
        starkinfra.user = user.exampleProject;
        bankCode = user.bankCode;
    });

    it('test_query', async () => {
        let requests = [];
        for await (let request of await starkinfra.strExternalRequest.query({limit: 5})) {
            requests.push(request);
        }
        assert(requests.length <= 5);
    });

    it('test_page', async () => {
        let [requests, cursor] = await starkinfra.strExternalRequest.page({limit: 2});
        assert(requests.length <= 2);
    });

    it('test_get', async function () {
        let requests = [];
        for await (let request of await starkinfra.strExternalRequest.query({limit: 1})) {
            requests.push(request);
        }
        if (requests.length === 0) {
            this.skip();
        }
        let request = await starkinfra.strExternalRequest.get(requests[0].id);
        assert(request.id === requests[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_create', async () => {
            let requests = await starkinfra.strExternalRequest.create([new starkinfra.StrExternalRequest({
                amount: 100,
                externalId: uniqueId.create(),
                bankCode: bankCode,
                accountNumber: '12345-6',
                branchCode: '0001',
                accountType: 'checking',
                name: 'Stark Bank S.A.',
                taxId: '20.018.183/0001-80',
                description: 'Treasury withdrawal',
                tags: ['treasury'],
            })]);
            assert(requests.length === 1);
            assert(requests[0].status === 'created');
        });
    });
});
