const assert = require('assert');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrInstitution', function () {
    this.timeout(10000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let institutions = [];
        for await (let institution of starkinfra.strInstitution.query({limit: 10000})) {
            institutions.push(institution);
        }
        assert(institutions.length >= 1);
        for (let institution of institutions) {
            assert(institution.ispb);
        }
    });
});
