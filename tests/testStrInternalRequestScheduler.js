const assert = require('assert');
const starkinfra = require('../index.js');

const readEnabled = process.env.STR_SANDBOX === '1';
const writeEnabled = readEnabled && process.env.STR_SANDBOX_WRITES === '1';

const collect = async (generator) => {
    let entities = [];
    for await (let entity of await generator) {
        entities.push(entity);
    }
    return entities;
};

// ./utils/user builds the credentials from the environment as soon as it is loaded, so it is only required once the sandbox is enabled.
describe('TestStrInternalRequestScheduler', function () {
    this.timeout(10000);

    before(function () {
        if (!readEnabled) {
            this.skip();
        }
        starkinfra.user = require('./utils/user').exampleProject;
    });

    it('test_query', async () => {
        let schedulers = await collect(starkinfra.strInternalRequestScheduler.query({limit: 5}));
        assert(schedulers.length <= 5);
    });

    it('test_page', async () => {
        let [schedulers, cursor] = await starkinfra.strInternalRequestScheduler.page({limit: 2});
        assert(schedulers.length <= 2);
    });

    it('test_get', async function () {
        // the API refuses the GET while the scheduler is created or an update is pending,
        // so the active scheduler is picked client-side
        let schedulers = await collect(starkinfra.strInternalRequestScheduler.query({limit: 5}));
        let active = schedulers.find(scheduler => scheduler.status === 'active');
        if (active === undefined) {
            this.skip();
        }
        let scheduler = await starkinfra.strInternalRequestScheduler.get(active.id);
        assert(scheduler.id === active.id);
    });

    describe('Update', function () {
        before(function () {
            if (!writeEnabled) {
                this.skip();
            }
        });

        it('test_update', async function () {
            let schedulers = await collect(starkinfra.strInternalRequestScheduler.query({limit: 5}));
            let active = schedulers.find(scheduler => scheduler.status === 'active');
            if (active === undefined) {
                this.skip();
            }
            let logs = await collect(starkinfra.strInternalRequestScheduler.log.query({schedulerIds: [active.id], limit: 1}));
            if (logs.length > 0 && logs[0].type === 'updating') {
                this.skip();
            }
            // re-sending the current configuration keeps it unchanged; it still queues an update to the BCB.
            // Never re-send the object as read: it carries '' and 0 on the side that is not used.
            let configuration = {};
            for (let side of ['settlement', 'electronic']) {
                let percentage = active[side + 'Percentage'];
                let amount = active[side + 'Amount'];
                if (percentage) {
                    configuration[side + 'Percentage'] = percentage;
                    continue;
                }
                if (amount) {
                    configuration[side + 'Amount'] = amount;
                }
            }
            if (Object.keys(configuration).length === 0) {
                this.skip();
            }
            let scheduler = await starkinfra.strInternalRequestScheduler.update(active.id, configuration);
            assert(scheduler.id === active.id);
            assert(scheduler.settlementPercentage === active.settlementPercentage);
            assert(scheduler.settlementAmount === active.settlementAmount);
            assert(scheduler.electronicPercentage === active.electronicPercentage);
            assert(scheduler.electronicAmount === active.electronicAmount);
        });
    });
});
