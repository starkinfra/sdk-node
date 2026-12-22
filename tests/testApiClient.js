const assert = require('assert');
const os = require('os');
const { createRequire } = require('module');
const { Ecdsa, PublicKey, Signature } = require('starkbank-ecdsa');
const starkinfra = require('../index.js');
const axios = createRequire(require.resolve('starkcore'))('axios').default;

// key.create() without a path writes the .pem files in the current folder
const [privateKey, publicKey] = starkinfra.key.create(os.tmpdir());

let requests;
let originalAdapter;
let originalUser;

function fakeApi(data) {
    requests = [];
    originalAdapter = axios.defaults.adapter;
    axios.defaults.adapter = async (config) => {
        requests.push(config);
        return { data: data, status: 200, statusText: 'OK', headers: {}, config: config };
    };
}

function restoreApi() {
    axios.defaults.adapter = originalAdapter;
}

function generateExampleApiClient(params = {}) {
    return new starkinfra.ApiClient({
        environment: 'sandbox',
        id: '5656565656565656',
        privateKey: privateKey,
        ...params
    });
}

function assertSignedBy(accessId) {
    assert.strictEqual(requests.length, 1);
    let headers = requests[0].headers;
    assert.strictEqual(headers['Access-Id'], accessId);
    assert(Ecdsa.verify(
        accessId + ':' + headers['Access-Time'] + ':',
        Signature.fromBase64(headers['Access-signature']),
        PublicKey.fromPem(publicKey)
    ));
}


describe('TestApiClientAccessId', function(){
    it('test_without_workspace', () => {
        assert.strictEqual(generateExampleApiClient().accessId(), 'api-client/5656565656565656');
        assert.strictEqual(generateExampleApiClient({workspaceId: null}).accessId(), 'api-client/5656565656565656');
        assert.strictEqual(generateExampleApiClient({workspaceId: ''}).accessId(), 'api-client/5656565656565656');
    });

    it('test_with_workspace', () => {
        let apiClient = generateExampleApiClient({workspaceId: '4848484848484848'});
        assert.strictEqual(apiClient.accessId(), 'api-client/5656565656565656/workspace/4848484848484848');
    });
});

describe('TestApiClientPrivateKey', function(){
    it('test_key_is_kept_without_pem', () => {
        let apiClient = generateExampleApiClient();
        assert.strictEqual(apiClient.pem, privateKey);
        assert.strictEqual(apiClient.privateKey().publicKey().toPem(), publicKey);
    });

    it('test_pem_is_used_when_informed', () => {
        let [otherPrivateKey, otherPublicKey] = starkinfra.key.create(os.tmpdir());
        let apiClient = generateExampleApiClient({pem: otherPrivateKey});
        assert.strictEqual(apiClient.pem, otherPrivateKey);
        assert.strictEqual(apiClient.privateKey().publicKey().toPem(), otherPublicKey);
    });

    it('test_invalid_key_is_rejected', () => {
        assert.throws(() => generateExampleApiClient({privateKey: 'invalid'}), /Private-key must be valid/);
    });
});

describe('TestApiClientReplace', function(){
    it('test_success', () => {
        let apiClient = generateExampleApiClient({workspaceId: '4848484848484848'});
        let replaced = starkinfra.apiClient.replace(apiClient, '1212121212121212');
        assert(replaced instanceof starkinfra.ApiClient);
        assert.notStrictEqual(replaced, apiClient);
        assert.strictEqual(replaced.id, apiClient.id);
        assert.strictEqual(replaced.environment, 'sandbox');
        assert.strictEqual(replaced.pem, privateKey);
        assert.strictEqual(replaced.accessId(), 'api-client/5656565656565656/workspace/1212121212121212');
        assert.strictEqual(apiClient.pem, privateKey);
        assert.strictEqual(apiClient.accessId(), 'api-client/5656565656565656/workspace/4848484848484848');
    });
});

describe('TestApiClientUser', function(){
    beforeEach(() => {
        originalUser = starkinfra.user;
        fakeApi({ balances: [{ id: '5656565656565656', amount: 200, currency: 'BRL' }] });
    });
    afterEach(() => {
        starkinfra.user = originalUser;
        restoreApi();
    });

    it('test_as_user_parameter', async () => {
        let balance = await starkinfra.issuingBalance.get({user: generateExampleApiClient()});
        assert.strictEqual(balance.amount, 200);
        assertSignedBy('api-client/5656565656565656');
    });

    it('test_as_default_user', async () => {
        starkinfra.user = generateExampleApiClient({workspaceId: '4848484848484848'});
        let balance = await starkinfra.issuingBalance.get();
        assert.strictEqual(balance.amount, 200);
        assertSignedBy('api-client/5656565656565656/workspace/4848484848484848');
    });
});

describe('TestApiClientBalanceGet', function(){
    this.timeout(10000);
    it('test_success', async function () {
        if (!process.env.SANDBOX_API_CLIENT_ID || !process.env.SANDBOX_API_CLIENT_PRIVATE_KEY) {
            this.skip();
        }
        let balance = await starkinfra.issuingBalance.get({user: require('./utils/user').exampleApiClient});
        assert(typeof balance.amount == 'number');
    });
});
