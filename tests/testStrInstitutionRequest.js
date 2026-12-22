const assert = require('assert');
const starkinfra = require('../index.js');
const uniqueId = require('./utils/uniqueId.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrInstitutionRequest', function () {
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
        for await (let request of await starkinfra.strInstitutionRequest.query({limit: 5})) {
            requests.push(request);
        }
        assert(requests.length <= 5);
    });

    it('test_page', async () => {
        let [requests, cursor] = await starkinfra.strInstitutionRequest.page({limit: 2});
        assert(requests.length <= 2);
    });

    it('test_get', async function () {
        let requests = [];
        for await (let request of await starkinfra.strInstitutionRequest.query({limit: 1})) {
            requests.push(request);
        }
        if (requests.length === 0) {
            this.skip();
        }
        let request = await starkinfra.strInstitutionRequest.get(requests[0].id);
        assert(request.id === requests[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_create', async () => {
            let requests = await starkinfra.strInstitutionRequest.create([new starkinfra.StrInstitutionRequest({
                amount: 100,
                externalId: uniqueId.create(),
                bankCode: bankCode,
                reason: 'settlementCorrection',
                reconciliationId: 'adj-0001',
                description: 'Settlement adjustment',
                tags: ['settlement'],
            })]);
            assert(requests.length === 1);
            assert(requests[0].status === 'created');
        });
    });
});
