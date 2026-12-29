const assert = require('assert');
const starkinfra = require('../index.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';
const reversalAmount = 100;

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrTedReversal', function () {
    this.timeout(10000);

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let reversals = [];
        for await (let reversal of await starkinfra.strTedReversal.query({limit: 5})) {
            reversals.push(reversal);
        }
        assert(reversals.length <= 5);
    });

    it('test_page', async () => {
        let [reversals, cursor] = await starkinfra.strTedReversal.page({limit: 2});
        assert(reversals.length <= 2);
    });

    it('test_get', async function () {
        let reversals = [];
        for await (let reversal of await starkinfra.strTedReversal.query({limit: 1})) {
            reversals.push(reversal);
        }
        if (reversals.length === 0) {
            this.skip();
        }
        let reversal = await starkinfra.strTedReversal.get(reversals[0].id);
        assert(reversal.id === reversals[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_create', async function () {
            let tedId = process.env.STR_SANDBOX_RECEIVED_TED_ID;
            if (!tedId) {
                // The TED must have been received by the sandbox participant
                this.skip();
            }
            let ted = await starkinfra.strTedRequest.get(tedId);
            assert(ted.flow === 'in', 'the TED must be received by the institution');
            assert(ted.status === 'success', 'the TED must be settled');
            assert(ted.amount >= reversalAmount, 'the TED must cover the reversal');
            let existing = [];
            for await (let reversal of await starkinfra.strTedReversal.query({endToEndIds: [ted.endToEndId], limit: 1})) {
                existing.push(reversal);
            }
            assert(existing.length === 0, 'the TED must not be reversed yet');
            let externalId = 'str-ted-reversal-test-' + ted.id;
            let reversals = await starkinfra.strTedReversal.create([new starkinfra.StrTedReversal({
                amount: reversalAmount,
                externalId: externalId,
                endToEndId: ted.endToEndId,
                reason: 'invalidAccount',
                description: 'Wrong account',
                tags: ['reversals'],
            })]);
            assert(reversals.length === 1);
            assert(reversals[0].status === 'created');
            assert(reversals[0].amount === reversalAmount);
            assert(reversals[0].endToEndId === ted.endToEndId);
            assert(reversals[0].externalId === externalId);
        });
    });
});
