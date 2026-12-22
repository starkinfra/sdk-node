const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcore = require('starkcore');
const starkcoreError = require('starkcore/starkcore/error.js');
const PrivateKey = require('starkbank-ecdsa').PrivateKey;
const Ecdsa = require('starkbank-ecdsa').Ecdsa;
const {fakeApi, restoreApi, exampleUser, fixture, requests, sandboxBase, collect, endpointOf, queryOf} = require('./transport.js');

const events = require('./fixtures/events.json');
const logOf = (directory) => require('../../sdk/' + directory + '/log/log.js').Log;

// subscription, resource directory, key that holds the snapshot of the entity inside the log
const strSubscriptions = [
    ['str-ted-request.in', 'strTedRequest', 'request'],
    ['str-ted-request.out', 'strTedRequest', 'request'],
    ['str-ted-reversal.in', 'strTedReversal', 'reversal'],
    ['str-ted-reversal.out', 'strTedReversal', 'reversal'],
    ['str-external-request.in', 'strExternalRequest', 'request'],
    ['str-external-request.out', 'strExternalRequest', 'request'],
    ['str-institution-request.in', 'strInstitutionRequest', 'request'],
    ['str-institution-request.out', 'strInstitutionRequest', 'request'],
    ['str-institution-reversal.in', 'strInstitutionReversal', 'reversal'],
    ['str-institution-reversal.out', 'strInstitutionReversal', 'reversal'],
    ['str-internal-request.in', 'strInternalRequest', 'request'],
    ['str-internal-request.out', 'strInternalRequest', 'request'],
    ['str-judicial-request.out', 'strJudicialRequest', 'request'],
    ['str-bacen-payment', 'strBacenPayment', 'payment'],
    ['str-bacen-payment-request', 'strBacenPaymentRequest', 'request'],
    ['str-internal-request-scheduler', 'strInternalRequestScheduler', 'scheduler'],
    ['bacen-user-permission-holmes', 'bacenUserPermissionHolmes', 'holmes'],
];

const publicKeyUrl = sandboxBase + 'public-key';
const eventsUrl = sandboxBase + 'event';

function newEvent(subscription) {
    return JSON.parse(JSON.stringify(events[subscription]));
}

// An event of another subscription, with a log shaped like the ones of the API.
function eventOf(subscription, log = {id: '5718398139318272', type: 'created', request: {amount: 1}}) {
    let body = newEvent('str-ted-request.in');
    body.event.subscription = subscription;
    body.event.log = log;
    return body;
}

function sign(content, privateKey) {
    return Ecdsa.sign(content, privateKey).toBase64();
}

function publicKeyResponse(privateKey) {
    return {data: {publicKeys: [{content: privateKey.publicKey().toPem()}]}};
}

describe('TestStrEvent', function () {
    let privateKey;
    let previousUser;

    before(() => {
        previousUser = starkinfra.user;
        starkinfra.user = exampleUser();
    });
    after(() => {
        starkinfra.user = previousUser;
    });
    beforeEach(() => {
        delete starkcore.cache['stark-public-key'];
        privateKey = new PrivateKey();
    });
    afterEach(() => {
        restoreApi();
        delete starkcore.cache['stark-public-key'];
    });

    async function parse(body, key = privateKey) {
        let content = JSON.stringify(body);
        return starkinfra.event.parse({content: content, signature: sign(content, key)});
    }

    it('the fixture holds all 17 STR subscriptions', () => {
        for (let [subscription] of strSubscriptions) {
            assert.strictEqual(events[subscription].event.subscription, subscription);
        }
        assert.strictEqual(new Set(strSubscriptions.map(entry => entry[0])).size, 17);
    });

    it('each STR subscription parses into its Log class', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        for (let [subscription, directory, snapshot] of strSubscriptions) {
            let input = newEvent(subscription);
            let event = await parse(input);
            let LogClass = logOf(directory);
            assert.ok(event instanceof starkinfra.Event, subscription);
            assert.strictEqual(event.subscription, subscription);
            assert.ok(event.log instanceof LogClass, subscription);
            assert.strictEqual(event.log.constructor, LogClass, subscription);
            assert.ok(event.log[snapshot], subscription);
            assert.deepStrictEqual(event.log[snapshot], input.event.log[snapshot], subscription);
            assert.strictEqual(event.log.id, input.event.log.id, subscription);
            assert.strictEqual(event.log.type, input.event.log.type, subscription);
            assert.deepStrictEqual({...event.log}, input.event.log, subscription);
        }
    });

    it('the typed log keeps a field the Log class does not name', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let input = newEvent('str-ted-request.in');
        input.event.log.futureField = 'x';
        let event = await parse(input);
        assert.ok(event.log instanceof logOf('strTedRequest'));
        assert.strictEqual(event.log.futureField, 'x');
    });

    it('the request inside the log reads the same as before', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let input = newEvent('str-ted-request.in');
        let event = await parse(input);
        assert.strictEqual(event.log.request.amount, input.event.log.request.amount);
    });

    it('unmapped subscriptions keep the raw log', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let bodies = [
            newEvent('str-notification'),
            newEvent('str-external-reversal.in'),
            newEvent('str-external-reversal.out'),
            eventOf('str-statement'),
            eventOf('pix-request.in'),
            eventOf('pix-request.out'),
            eventOf('issuing-card'),
            eventOf('credit-note'),
        ];
        for (let body of bodies) {
            let expected = JSON.parse(JSON.stringify(body.event.log));
            let event = await parse(body);
            let subscription = body.event.subscription;
            assert.deepStrictEqual(event.log, expected, subscription);
            assert.strictEqual(event.log.constructor, Object, subscription);
        }
    });

    it('contained names map exactly', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let scheduler = await parse(newEvent('str-internal-request-scheduler'));
        assert.strictEqual(scheduler.log.constructor, logOf('strInternalRequestScheduler'));
        assert.ok(!(scheduler.log instanceof logOf('strInternalRequest')));

        let paymentRequest = await parse(newEvent('str-bacen-payment-request'));
        assert.strictEqual(paymentRequest.log.constructor, logOf('strBacenPaymentRequest'));
        assert.ok(!(paymentRequest.log instanceof logOf('strBacenPayment')));

        let payment = await parse(newEvent('str-bacen-payment'));
        assert.strictEqual(payment.log.constructor, logOf('strBacenPayment'));

        let nearMisses = [
            'str-internal-request-scheduler.in',
            'str-bacen-payment-request.out',
            'str-bacen-payment.in',
            'str-ted-request',
            'str-ted-request.in2',
            'str-ted-request.in ',
            'STR-TED-REQUEST.IN',
            'str-judicial-request.in',
            'bacen-user-permission-holmes.out',
            'constructor',
            'toString',
            'hasOwnProperty',
        ];
        for (let subscription of nearMisses) {
            let body = eventOf(subscription);
            let expected = JSON.parse(JSON.stringify(body.event.log));
            let event = await parse(body);
            assert.deepStrictEqual(event.log, expected, subscription);
            assert.strictEqual(event.log.constructor, Object, subscription);
        }
    });

    it('a null log on an STR subscription stays null', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let body = newEvent('str-ted-request.in');
        body.event.log = null;
        let event = await parse(body);
        assert.strictEqual(event.log, null);
        assert.strictEqual(event.subscription, 'str-ted-request.in');
    });

    it('a valid signature parses with the fetched key and then with the cached key', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let first = await parse(newEvent('str-ted-request.in'));
        assert.ok(first.log instanceof logOf('strTedRequest'));
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), publicKeyUrl);

        let second = await parse(newEvent('str-ted-reversal.out'));
        assert.ok(second.log instanceof logOf('strTedReversal'));
        assert.strictEqual(requests.length, 1, 'the cached key is used without a new request');
    });

    it('a valid signature parses with a key already in the cache', async () => {
        fakeApi([{networkError: true}]);
        starkcore.cache['stark-public-key'] = privateKey.publicKey();
        let event = await parse(newEvent('str-internal-request.out'));
        assert.ok(event.log instanceof logOf('strInternalRequest'));
        assert.strictEqual(requests.length, 0);
    });

    describe('parse rejects', function () {
        async function assertRejected(content, signature) {
            let event = null;
            await assert.rejects(
                async () => {
                    event = await starkinfra.event.parse({content: content, signature: signature});
                },
                (error) => {
                    assert.ok(error instanceof starkcoreError.InvalidSignatureError);
                    return true;
                }
            );
            assert.strictEqual(event, null);
        }

        it('a tampered STR event', async () => {
            fakeApi([publicKeyResponse(privateKey)]);
            let content = JSON.stringify(newEvent('str-ted-request.in'));
            let signature = sign(content, privateKey);
            await assertRejected(content.replace('150000', '150001'), signature);
        });

        it('a signature from another key', async () => {
            fakeApi([publicKeyResponse(privateKey)]);
            let content = JSON.stringify(newEvent('str-ted-request.in'));
            await assertRejected(content, sign(content, new PrivateKey()));
        });

        it('a malformed signature', async () => {
            fakeApi([publicKeyResponse(privateKey)]);
            let content = JSON.stringify(newEvent('str-ted-request.in'));
            await assertRejected(content, 'not a signature');
        });

        it('a missing signature', async () => {
            fakeApi([publicKeyResponse(privateKey)]);
            let content = JSON.stringify(newEvent('str-ted-request.in'));
            await assertRejected(content, undefined);
            await assertRejected(content, null);
            await assertRejected(content, '');
        });

        it('a tampered event against a cached key', async () => {
            fakeApi([publicKeyResponse(privateKey)]);
            await parse(newEvent('str-ted-request.in'));
            let content = JSON.stringify(newEvent('str-ted-request.in'));
            let signature = sign(content, privateKey);
            await assertRejected(content.replace('150000', '150001'), signature);
        });
    });

    describe('reads', function () {
        function envelope(subscription) {
            return newEvent(subscription).event;
        }

        it('get, query, page, update and delete type the STR log', async () => {
            let strEvent = envelope('str-ted-request.in');
            let reversalEvent = envelope('str-ted-reversal.out');
            let rawEvent = envelope('str-notification');

            fakeApi([{data: {event: strEvent}}]);
            let got = await starkinfra.event.get('5719405850615801');
            assert.ok(got instanceof starkinfra.Event);
            assert.ok(got.log instanceof logOf('strTedRequest'));
            assert.strictEqual(got.log.request.amount, strEvent.log.request.amount);

            fakeApi([{data: {events: [strEvent, rawEvent, reversalEvent], cursor: null}}]);
            let queried = await collect(starkinfra.event.query({limit: 3}));
            assert.strictEqual(queried.length, 3);
            assert.ok(queried[0].log instanceof logOf('strTedRequest'));
            assert.strictEqual(queried[1].log.constructor, Object);
            assert.ok(queried[2].log instanceof logOf('strTedReversal'));

            fakeApi([{data: {events: [reversalEvent, rawEvent, strEvent], cursor: 'next'}}]);
            let [paged, cursor] = await starkinfra.event.page({limit: 3});
            assert.strictEqual(cursor, 'next');
            assert.strictEqual(paged.length, 3);
            assert.ok(paged[0].log instanceof logOf('strTedReversal'));
            assert.strictEqual(paged[1].log.constructor, Object);
            assert.ok(paged[2].log instanceof logOf('strTedRequest'));

            fakeApi([{data: {event: strEvent}}]);
            let updated = await starkinfra.event.update('5719405850615801', {isDelivered: true});
            assert.strictEqual(requests[0].method.toUpperCase(), 'PATCH');
            assert.ok(updated.log instanceof logOf('strTedRequest'));

            fakeApi([{data: {event: reversalEvent}}]);
            let deleted = await starkinfra.event.delete('5719405850615801');
            assert.strictEqual(requests[0].method.toUpperCase(), 'DELETE');
            assert.ok(deleted.log instanceof logOf('strTedReversal'));
        });

        it('get, update and delete leave a non STR event untouched', async () => {
            let rawEvent = envelope('str-notification');
            let expected = JSON.parse(JSON.stringify(rawEvent.log));
            let calls = [
                () => starkinfra.event.get('1'),
                () => starkinfra.event.update('1', {isDelivered: true}),
                () => starkinfra.event.delete('1'),
            ];
            for (let call of calls) {
                fakeApi([{data: {event: JSON.parse(JSON.stringify(rawEvent))}}]);
                let result = await call();
                assert.deepStrictEqual(result.log, expected);
                assert.strictEqual(result.log.constructor, Object);
            }
        });

        it('event reads surface API failures', async () => {
            fakeApi([{status: 500, data: {}}]);
            await assert.rejects(starkinfra.event.get('1'), error => {
                assert.ok(error instanceof starkcoreError.InternalServerError);
                assert.strictEqual(error.status, 500);
                return true;
            });

            fakeApi([{status: 400, data: {errors: [{code: 'invalidLimit', message: 'Invalid limit'}]}}]);
            await assert.rejects(starkinfra.event.page({limit: 1}), error => {
                assert.ok(error instanceof starkcoreError.InputErrors);
                assert.strictEqual(error.errors[0].code, 'invalidLimit');
                return true;
            });

            fakeApi([{status: 500, data: {}}]);
            await assert.rejects(starkinfra.event.update('1', {isDelivered: true}), error => {
                assert.ok(error instanceof starkcoreError.InternalServerError);
                assert.strictEqual(error.status, 500);
                return true;
            });
            assert.strictEqual(requests[0].method.toUpperCase(), 'PATCH');

            fakeApi([{status: 400, data: {errors: [{code: 'invalidEventId', message: 'Invalid id'}]}}]);
            await assert.rejects(starkinfra.event.delete('1'), error => {
                assert.ok(error instanceof starkcoreError.InputErrors);
                assert.strictEqual(error.errors[0].code, 'invalidEventId');
                return true;
            });
            assert.strictEqual(requests[0].method.toUpperCase(), 'DELETE');

            fakeApi([
                {data: {events: [envelope('str-ted-request.in')], cursor: 'c'}},
                {status: 500, data: {}},
            ]);
            let yielded = [];
            await assert.rejects(
                async () => {
                    for await (let event of await starkinfra.event.query({limit: 200})) {
                        yielded.push(event);
                    }
                },
                error => {
                    assert.ok(error instanceof starkcoreError.InternalServerError);
                    assert.strictEqual(error.status, 500);
                    return true;
                }
            );
            assert.strictEqual(yielded.length, 1);
            assert.ok(yielded[0].log instanceof logOf('strTedRequest'));
            assert.strictEqual(requests.length, 2);
        });

        it('query keeps the request shape', async () => {
            fakeApi([{data: {events: [envelope('str-ted-request.in')], cursor: null}}]);
            await collect(starkinfra.event.query({limit: 1, isDelivered: true}));
            assert.strictEqual(requests.length, 1);
            assert.strictEqual(endpointOf(requests[0]), eventsUrl);
            let query = new Map(queryOf(requests[0]));
            assert.strictEqual(query.get('limit'), '1');
            assert.strictEqual(query.get('isDelivered'), 'true');
        });

        it('query sends nothing until iteration', async () => {
            fakeApi([{data: {events: [envelope('str-ted-request.in')], cursor: null}}]);
            let generator = await starkinfra.event.query({limit: 1});
            assert.strictEqual(requests.length, 0);
            let first = await generator.next();
            assert.strictEqual(requests.length, 1);
            assert.ok(first.value.log instanceof logOf('strTedRequest'));
            let last = await generator.next();
            assert.strictEqual(last.done, true);
        });
    });
});
