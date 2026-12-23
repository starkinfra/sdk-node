const assert = require('assert');
const starkinfra = require('../index.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';
const requestId = process.env.STR_SANDBOX_BACEN_PAYMENT_REQUEST_ID;

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrBacenPayment', function () {
    this.timeout(10000);

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let payments = [];
        for await (let payment of await starkinfra.strBacenPayment.query({limit: 5})) {
            payments.push(payment);
        }
        assert(payments.length <= 5);
    });

    it('test_page', async () => {
        let [payments, cursor] = await starkinfra.strBacenPayment.page({limit: 2});
        assert(payments.length <= 2);
    });

    it('test_get', async function () {
        let payments = [];
        for await (let payment of await starkinfra.strBacenPayment.query({limit: 1})) {
            payments.push(payment);
        }
        if (payments.length === 0) {
            this.skip();
        }
        let payment = await starkinfra.strBacenPayment.get(payments[0].id);
        assert(payment.id === payments[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
            if (!requestId) {
                // The charge is identified beforehand, because paying it moves funds.
                this.skip();
            }
        });

        it('test_create', async () => {
            let request = await starkinfra.strBacenPaymentRequest.get(requestId);
            assert(request.status === 'created', 'the Bacen payment request must be open for payment');
            // No filter finds payments by originalEndToEndId, so scan those created since the request arrived.
            let since = new Date(request.created);
            since.setDate(since.getDate() - 1);
            for await (let existing of await starkinfra.strBacenPayment.query({after: since})) {
                assert(existing.originalEndToEndId !== request.endToEndId, 'the Bacen payment request already has payment ' + existing.id + ' (' + existing.status + ')');
            }
            let externalId = 'str-bacen-payment-test-' + request.id;
            let payments = await starkinfra.strBacenPayment.create([new starkinfra.StrBacenPayment({
                amount: request.amount,
                originalEndToEndId: request.endToEndId,
                externalId: externalId,
                description: 'Bacen payment test',
                tags: ['bacen-payments'],
            })]);
            assert(payments.length === 1);
            assert(payments[0].status === 'created');
            assert(payments[0].amount === request.amount);
            assert(payments[0].originalEndToEndId === request.endToEndId);
            assert(payments[0].externalId === externalId);
        });
    });
});
