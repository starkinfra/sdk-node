const assert = require('assert');
const starkinfra = require('../index.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestBacenUserPermissionHolmes', function () {
    this.timeout(10000);

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let holmes = [];
        for await (let sherlock of await starkinfra.bacenUserPermissionHolmes.query({limit: 5})) {
            holmes.push(sherlock);
        }
        assert(holmes.length <= 5);
    });

    it('test_page', async () => {
        let [holmes, cursor] = await starkinfra.bacenUserPermissionHolmes.page({limit: 2});
        assert(holmes.length <= 2);
    });

    it('test_get', async function () {
        let holmes = [];
        for await (let sherlock of await starkinfra.bacenUserPermissionHolmes.query({limit: 1})) {
            holmes.push(sherlock);
        }
        if (holmes.length === 0) {
            this.skip();
        }
        let sherlock = await starkinfra.bacenUserPermissionHolmes.get(holmes[0].id);
        assert(sherlock.id === holmes[0].id);
    });

    describe('Create', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_create', async () => {
            // sandbox test tax id
            let holmes = await starkinfra.bacenUserPermissionHolmes.create([
                new starkinfra.BacenUserPermissionHolmes({taxId: '999.999.998-08', tags: ['permission-holmes-test']}),
            ]);
            assert(holmes.length === 1);
            assert(holmes[0].status === 'created');
            assert(holmes[0].taxId === '999.999.998-08');
        });
    });
});
