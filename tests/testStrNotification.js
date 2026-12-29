const assert = require('assert');
const starkinfra = require('../index.js');

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrNotification', function () {
    this.timeout(10000);

    before(function () {
        if (process.env.STR_SANDBOX !== '1') {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let notifications = [];
        for await (let notification of await starkinfra.strNotification.query({limit: 5})) {
            notifications.push(notification);
        }
        assert(notifications.length <= 5);
    });

    it('test_page', async () => {
        let [notifications, cursor] = await starkinfra.strNotification.page({limit: 2});
        assert(notifications.length <= 2);
    });

    it('test_get', async function () {
        let notifications = [];
        for await (let notification of await starkinfra.strNotification.query({limit: 1})) {
            notifications.push(notification);
        }
        if (notifications.length === 0) {
            this.skip();
        }
        let notification = await starkinfra.strNotification.get(notifications[0].id);
        assert(notification.id === notifications[0].id);
    });
});
