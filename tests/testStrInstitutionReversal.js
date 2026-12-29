const assert = require('assert');
const starkinfra = require('../index.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';
const reversalAmount = 100;

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrInstitutionReversal', function () {
    this.timeout(10000);

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let reversals = [];
        for await (let reversal of await starkinfra.strInstitutionReversal.query({limit: 5})) {
            reversals.push(reversal);
        }
        assert(reversals.length <= 5);
    });

    it('test_page', async () => {
        let [reversals, cursor] = await starkinfra.strInstitutionReversal.page({limit: 2});
        assert(reversals.length <= 2);
    });

    it('test_get', async function () {
        let reversals = [];
        for await (let reversal of await starkinfra.strInstitutionReversal.query({limit: 1})) {
            reversals.push(reversal);
        }
        if (reversals.length === 0) {
            this.skip();
        }
        let reversal = await starkinfra.strInstitutionReversal.get(reversals[0].id);
        assert(reversal.id === reversals[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_create', async function () {
            let requestId = process.env.STR_SANDBOX_RECEIVED_INSTITUTION_REQUEST_ID;
            if (!requestId) {
                // The institution request must have been received by the sandbox participant
                this.skip();
            }
            let request = await starkinfra.strInstitutionRequest.get(requestId);
            assert(request.flow === 'in', 'the institution request must be received by the institution');
            assert(request.status === 'success', 'the institution request must be settled');
            assert(request.amount >= reversalAmount, 'the institution request must cover the reversal');
            let existing = [];
            for await (let reversal of await starkinfra.strInstitutionReversal.query({endToEndIds: [request.endToEndId], limit: 1})) {
                existing.push(reversal);
            }
            assert(existing.length === 0, 'the institution request must not be reversed yet');
            let externalId = 'str-institution-reversal-test-' + request.id;
            let reversals = await starkinfra.strInstitutionReversal.create([new starkinfra.StrInstitutionReversal({
                amount: reversalAmount,
                externalId: externalId,
                endToEndId: request.endToEndId,
                reason: 'invalidAccount',
                description: 'Wrong account',
                tags: ['reversals'],
            })]);
            assert(reversals.length === 1);
            assert(reversals[0].status === 'created');
            assert(reversals[0].amount === reversalAmount);
            assert(reversals[0].endToEndId === request.endToEndId);
            assert(reversals[0].externalId === externalId);
        });
    });
});
