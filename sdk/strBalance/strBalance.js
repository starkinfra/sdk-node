const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrBalance extends Resource {
    /**
     *
     * StrBalance object
     *
     * @description The StrBalance represents the current balance of your settlement and electronic accounts at the Central Bank of Brazil (BCB).
     * Balances are refreshed periodically by balance queries answered by the BCB, so each one reflects the last value it returned.
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the balance. ex: '9901000000000001'
     * @param amount [integer]: current balance amount in cents. ex: 1234 (= R$ 12.34)
     * @param type [string]: treasury account the balance belongs to. Options: 'settlement', 'electronic'
     * @param currency [string]: currency of the balance amount. ex: 'BRL'
     * @param updated [string]: latest update datetime for the StrBalance. ex: '2022-01-01T00:00:00.000000+00:00'
     *
     */
    constructor({id = null, amount = null, type = null, currency = null, updated = null}) {
        super(id);

        this.amount = amount;
        this.type = type;
        this.currency = currency;
        this.updated = check.datetime(updated);
    }
}

exports.StrBalance = StrBalance;
let resource = {'class': exports.StrBalance, 'name': 'StrBalance'};

exports.query = async function ({user} = {}) {
    /**
     *
     * Retrieve StrBalances
     *
     * @description Receive a generator of StrBalance objects, one for each treasury account, retrieved from the Stark Infra API.
     * This route is not paginated: it always returns every account at once, in a single request.
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrBalance objects with updated attributes
     *
     */
    return rest.getList(resource, {}, user);
};
