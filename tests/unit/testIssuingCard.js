const assert = require('assert');
const starkinfra = require('../../index.js');
const {exampleUser, fakeApi, restoreApi, requests, sandboxBase, assertSigned} = require('./transport');

const resourceUrl = sandboxBase + 'issuing-card';

const cardFields = {
    holderName: 'Tony Stark',
    holderTaxId: '012.345.678-90',
    holderExternalId: 'my-entity/123',
    productId: '53810200',
};

describe('TestIssuingCardExpiration', function () {
    let user;
    beforeEach(() => { user = exampleUser(); });
    afterEach(restoreApi);

    it('keeps the month string as given', () => {
        let card = new starkinfra.IssuingCard({...cardFields, expiration: '2029-07'});
        assert.strictEqual(card.expiration, '2029-07');
    });

    it('sends the month string untouched, signed, with the expiration expanded', async () => {
        fakeApi([{data: {cards: [{id: '5656565656565656', expiration: '2029-07-31T23:59:59.999999+00:00'}]}}]);
        let card = new starkinfra.IssuingCard({...cardFields, expiration: '2029-07'});
        await starkinfra.issuingCard.create([card], {expand: ['expiration'], user: user});
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].url, resourceUrl + '?expand=expiration');
        assertSigned(user, requests[0]);
        assert.strictEqual(JSON.parse(requests[0].data).cards[0].expiration, '2029-07');
    });

    it('does not send the field when it is omitted', async () => {
        fakeApi([{data: {cards: [{id: '5656565656565656'}]}}]);
        await starkinfra.issuingCard.create([new starkinfra.IssuingCard(cardFields)], {user: user});
        assert.ok(!('expiration' in JSON.parse(requests[0].data).cards[0]));
    });

    it('returns the applied expiration as the API sent it', async () => {
        fakeApi([{data: {cards: [{id: '5656565656565656', expiration: '2029-07-31T23:59:59.999999+00:00'}]}}]);
        let card = new starkinfra.IssuingCard({...cardFields, expiration: '2029-07'});
        let created = await starkinfra.issuingCard.create([card], {expand: ['expiration'], user: user});
        assert.strictEqual(created[0].expiration, '2029-07-31T23:59:59.999999+00:00');
    });

    it('sends invalid string values as given, so the API validates them', async () => {
        for (let invalid of ['07/29', '2029/07', '2029-13', 'next year']) {
            fakeApi([{data: {cards: [{id: '1'}]}}]);
            let card = new starkinfra.IssuingCard({...cardFields, expiration: invalid});
            await starkinfra.issuingCard.create([card], {user: user});
            assert.strictEqual(JSON.parse(requests[0].data).cards[0].expiration, invalid);
        }
    });

    it('raises the API error with the invalidExpiration code on a 400', async () => {
        let body = {errors: [{code: 'invalidExpiration', message: 'Element 0: "expiration" must be in the YYYY-MM format'}]};
        fakeApi([{status: 400, data: body}]);
        let card = new starkinfra.IssuingCard({...cardFields, expiration: '07/29'});
        await assert.rejects(starkinfra.issuingCard.create([card], {user: user}), error => {
            assert.strictEqual(error.status, 400);
            assert.strictEqual(error.errors[0].code, 'invalidExpiration');
            return true;
        });
    });

    it('keeps expiration in its constructor position', () => {
        let names = Object.keys(new starkinfra.IssuingCard({}));
        assert.ok(names.indexOf('expiration') > names.indexOf('securityCode'));
    });
});
