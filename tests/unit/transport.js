const assert = require('assert');
const fs = require('fs');
const path = require('path');
const createRequire = require('module').createRequire;
const starkinfra = require('../../index.js');
const PrivateKey = require('starkbank-ecdsa').PrivateKey;
const Ecdsa = require('starkbank-ecdsa').Ecdsa;
const Signature = require('starkbank-ecdsa').Signature;

// The axios instance that starkcore resolves, which may not be the one resolved from this repository.
const axios = createRequire(require.resolve('starkcore'))('axios').default;

exports.sandboxBase = 'https://sandbox.api.starkinfra.com/v2/';

// Every config that reached the adapter, oldest first. The array is emptied, never replaced, by fakeApi.
exports.requests = [];

let originalAdapter = null;

// Each call consumes the next response, and the last one repeats. A response is {data, status = 200},
// or {networkError: true} for a failure with no HTTP answer.
exports.fakeApi = function (responses) {
    exports.requests.length = 0;
    originalAdapter = originalAdapter || axios.defaults.adapter;
    let next = 0;
    axios.defaults.adapter = async (config) => {
        exports.requests.push(config);
        let fake = responses[Math.min(next, responses.length - 1)];
        next += 1;
        if (fake.networkError) {
            throw new axios.AxiosError('Network Error', 'ERR_NETWORK', config);
        }
        let status = fake.status || 200;
        let response = {data: fake.data, status: status, statusText: '', headers: {}, config: config};
        if (status < 400) {
            return response;
        }
        // The real adapter rejects like this, with the code axios picks by status class; a custom adapter that only
        // returns a 4xx/5xx does not fail the call.
        let code = status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST';
        throw new axios.AxiosError('Request failed with status code ' + status, code, config, null, response);
    };
};

exports.restoreApi = function () {
    if (originalAdapter) {
        axios.defaults.adapter = originalAdapter;
    }
    originalAdapter = null;
};

exports.exampleUser = function () {
    return new starkinfra.Project({
        environment: 'sandbox',
        id: '1000000000000001',
        privateKey: new PrivateKey().toPem(),
    });
};

exports.fixture = function (slug, operation) {
    let file = path.join(__dirname, 'fixtures', slug + '.json');
    return JSON.parse(fs.readFileSync(file, 'utf8'))[operation];
};

// Core signs accessId:accessTime:body, with an empty body for a GET.
exports.assertSigned = function (user, config) {
    let accessId = config.headers.get('Access-Id');
    let accessTime = config.headers.get('Access-Time');
    let signature = config.headers.get('Access-Signature');
    assert.strictEqual(accessId, user.accessId());
    assert.ok(accessTime);
    assert.ok(signature);
    let body = config.data || '';
    let message = accessId + ':' + accessTime + ':' + body;
    assert.ok(Ecdsa.verify(message, Signature.fromBase64(signature), user.privateKey().publicKey()));
};

exports.queryOf = function (config) {
    return [...new URL(config.url).searchParams.entries()];
};

exports.endpointOf = function (config) {
    return config.url.split('?')[0];
};

exports.collect = async function (generator) {
    let entities = [];
    for await (let entity of await generator) {
        entities.push(entity);
    }
    return entities;
};
