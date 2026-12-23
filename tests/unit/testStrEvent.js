const assert = require('assert');
const starkinfra = require('../../index.js');
const starkcore = require('starkcore');
const starkcoreError = require('starkcore/starkcore/error.js');
const PrivateKey = require('starkbank-ecdsa').PrivateKey;
const Ecdsa = require('starkbank-ecdsa').Ecdsa;
const {fakeApi, restoreApi, exampleUser, fixture, requests, sandboxBase, collect, endpointOf, queryOf} = require('./transport.js');

const events = require('./fixtures/events.json');

// subscription, key that holds the snapshot of the entity inside the log
const strSubscriptions = [
    ['str-ted-request.in', 'request'],
    ['str-ted-request.out', 'request'],
    ['str-ted-reversal.in', 'reversal'],
    ['str-ted-reversal.out', 'reversal'],
    ['str-external-request.in', 'request'],
    ['str-external-request.out', 'request'],
    ['str-institution-request.in', 'request'],
    ['str-institution-request.out', 'request'],
    ['str-institution-reversal.in', 'reversal'],
    ['str-institution-reversal.out', 'reversal'],
    ['str-internal-request.in', 'request'],
    ['str-internal-request.out', 'request'],
    ['str-judicial-request.out', 'request'],
    ['str-bacen-payment', 'payment'],
    ['str-bacen-payment-request', 'request'],
    ['str-internal-request-scheduler', 'scheduler'],
    ['bacen-user-permission-holmes', 'holmes'],
];

const publicKeyUrl = sandboxBase + 'public-key';
const eventsUrl = sandboxBase + 'event';

function newEvent(subscription) {
    return JSON.parse(JSON.stringify(events[subscription]));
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

    // Event keeps the log the API sends for every subscription, STR included: it is the plain object of the
    // payload, with the snapshot of the entity under its key.
    it('each STR subscription parses with the log the API sends', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        for (let [subscription, snapshot] of strSubscriptions) {
            let input = newEvent(subscription);
            let event = await parse(input);
            assert.ok(event instanceof starkinfra.Event, subscription);
            assert.strictEqual(event.subscription, subscription);
            assert.deepStrictEqual(event.log, input.event.log, subscription);
            assert.strictEqual(event.log.constructor, Object, subscription);
            assert.ok(event.log[snapshot], subscription);
        }
    });

    it('a valid signature parses with the fetched key and then with the cached key', async () => {
        fakeApi([publicKeyResponse(privateKey)]);
        let first = await parse(newEvent('str-ted-request.in'));
        assert.strictEqual(first.subscription, 'str-ted-request.in');
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(requests[0].method.toUpperCase(), 'GET');
        assert.strictEqual(endpointOf(requests[0]), publicKeyUrl);

        let second = await parse(newEvent('str-ted-reversal.out'));
        assert.strictEqual(second.subscription, 'str-ted-reversal.out');
        assert.strictEqual(requests.length, 1, 'the cached key is used without a new request');
    });

    it('a valid signature parses with a key already in the cache', async () => {
        fakeApi([{networkError: true}]);
        starkcore.cache['stark-public-key'] = privateKey.publicKey();
        let event = await parse(newEvent('str-internal-request.out'));
        assert.strictEqual(event.subscription, 'str-internal-request.out');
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

        it('get, query, page, update and delete return the STR log the API sends', async () => {
            let strEvent = envelope('str-ted-request.in');
            let reversalEvent = envelope('str-ted-reversal.out');
            let calls = [
                [() => starkinfra.event.get('5719405850615801'), [strEvent]],
                [() => collect(starkinfra.event.query({limit: 2})), [strEvent, reversalEvent]],
                [async () => (await starkinfra.event.page({limit: 2}))[0], [reversalEvent, strEvent]],
                [() => starkinfra.event.update('5719405850615801', {isDelivered: true}), [strEvent]],
                [() => starkinfra.event.delete('5719405850615801'), [reversalEvent]],
            ];
            for (let [call, sent] of calls) {
                let expected = sent.map(event => JSON.parse(JSON.stringify(event.log)));
                let data = sent.length === 1 ? {event: sent[0]} : {events: sent, cursor: null};
                fakeApi([{data: JSON.parse(JSON.stringify(data))}]);
                let result = await call();
                let received = Array.isArray(result) ? result : [result];
                assert.deepStrictEqual(received.map(event => event.log), expected);
                for (let event of received) {
                    assert.ok(event instanceof starkinfra.Event);
                    assert.strictEqual(event.log.constructor, Object);
                }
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
            assert.strictEqual(yielded[0].subscription, 'str-ted-request.in');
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
            assert.strictEqual(first.value.subscription, 'str-ted-request.in');
            let last = await generator.next();
            assert.strictEqual(last.done, true);
        });
    });
});
