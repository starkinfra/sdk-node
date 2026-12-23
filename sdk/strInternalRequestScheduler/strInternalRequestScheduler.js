const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrInternalRequestScheduler extends Resource {
    /**
     *
     * StrInternalRequestScheduler object
     *
     * @description An STR Internal Request Scheduler registers at the BCB an automatic movement of funds between your own treasury accounts.
     * Each institution holds a single scheduler: the API rejects the creation if one already exists, or while another is still being registered.
     * The scheduler is created with status 'created' and changes only reflect on the stored object once the BCB confirms them; follow the transition through the logs.
     * When you initialize a StrInternalRequestScheduler, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the object
     * to the Stark Infra API and returns the created object.
     * For each account (settlement and electronic), percentage and amount are mutually exclusive, and at least one of the four parameters must be sent.
     * The SDK does not check either rule: the API does. Percentages are sent as strings and amounts in cents as integers, exactly as you pass them.
     * On the returned object, the side that is not used comes back as '' (percentage) or 0 (amount).
     * The API refuses to get a scheduler while it is 'created' (not yet confirmed by the BCB) or while an update is pending.
     * Follow it through the query function and the logs meanwhile.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code, never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     * The scheduler has no externalId, so there is no idempotent retry: after a create fails with anything other than a 400, query the schedulers before creating again. For an update, use the log check described in update.
     *
     * Parameters (optional):
     * @param settlementPercentage [string, default null]: percentage of the settlement account balance to move, as a string between '0' and '100'. Mutually exclusive with settlementAmount. ex: '80'
     * @param settlementAmount [integer, default null]: amount in cents to move from the settlement account. Mutually exclusive with settlementPercentage. ex: 1000000 (R$ 10000.00)
     * @param electronicPercentage [string, default null]: percentage of the electronic account balance to move, as a string between '0' and '100'. Mutually exclusive with electronicAmount. ex: '50'
     * @param electronicAmount [integer, default null]: amount in cents to move from the electronic account. Mutually exclusive with electronicPercentage. ex: 1000000 (R$ 10000.00)
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the scheduler. ex: '5629499534213120'
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param status [string]: current status of the scheduler. Options: 'created', 'active', 'failed'
     * @param created [string]: creation datetime for the StrInternalRequestScheduler. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrInternalRequestScheduler. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    settlementPercentage = null, settlementAmount = null, electronicPercentage = null,
                    electronicAmount = null, id = null, bankCode = null, status = null, created = null,
                    updated = null
                }) {
        super(id);

        this.settlementPercentage = settlementPercentage;
        this.settlementAmount = settlementAmount;
        this.electronicPercentage = electronicPercentage;
        this.electronicAmount = electronicAmount;
        this.bankCode = bankCode;
        this.status = status;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrInternalRequestScheduler = StrInternalRequestScheduler;
let resource = {'class': exports.StrInternalRequestScheduler, 'name': 'StrInternalRequestScheduler'};

exports.create = async function (scheduler, {user} = {}) {
    /**
     *
     * Create a StrInternalRequestScheduler
     *
     * @description Register at the BCB an automatic movement of funds between your treasury accounts.
     * Each institution holds a single scheduler. The API rejects the call if one already exists or is still being registered.
     * There is no externalId: after a failure other than a 400 (a 500, a network failure or any other status), query the schedulers before creating again.
     * Once it exists, use update to change it.
     *
     * Parameters (required):
     * @param scheduler [StrInternalRequestScheduler object or object]: StrInternalRequestScheduler object to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrInternalRequestScheduler object with updated attributes
     *
     */
    return rest.postSingle(resource, scheduler, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrInternalRequestScheduler
     *
     * @description Receive a single StrInternalRequestScheduler object previously created in the Stark Infra API by its id.
     * The API refuses the request while the scheduler is 'created' or an update is pending.
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '5629499534213120'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrInternalRequestScheduler object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, user} = {}) {
    /**
     *
     * Retrieve StrInternalRequestSchedulers
     *
     * @description Receive a generator of StrInternalRequestScheduler objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'active', 'failed'
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrInternalRequestScheduler objects with updated attributes
     *
     */
    let query = {
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, after, before, status, user} = {}) {
    /**
     *
     * Retrieve paged StrInternalRequestSchedulers
     *
     * @description Receive a list of up to 100 StrInternalRequestScheduler objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'active', 'failed'
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrInternalRequestScheduler objects with updated attributes and cursor to retrieve the next page of StrInternalRequestScheduler objects
     *
     */
    let query = {
        cursor: cursor,
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
    };
    return rest.getPage(resource, query, user);
};

exports.update = async function (id, {settlementPercentage, settlementAmount, electronicPercentage, electronicAmount, user} = {}) {
    /**
     *
     * Update a StrInternalRequestScheduler
     *
     * @description The update replaces the whole configuration: send every field you want to keep, because any field you omit is removed from the scheduler.
     * Passing null or undefined is the same as omitting the field. A scheduler read from the API returns the unused side as '' and 0: pass only the value in use for each account, never both.
     * Calling update with no field sends an empty body: by the documented rule it would remove the configuration of both accounts, but how the API handles an update with no field is not confirmed yet, so always send the configuration you want to keep.
     * The change is queued to the BCB and takes effect only once the BCB confirms it; follow it through the logs.
     * For each account, percentage and amount are mutually exclusive, as on creation. The SDK sends exactly the fields you inform and does not check the rule: the API does.
     * The API refuses the update while the scheduler is 'created' (not yet confirmed by the BCB) and while a previous update is still pending.
     * There is no externalId. After a failure other than a 400 (a 500, a network failure or any other status), before calling again, look for an 'updating' log of this scheduler (log.query with schedulerIds) created after your call and whose snapshot carries the configuration you sent: an older 'updating' log does not confirm your call. A refusal because an update is pending (error.status === 400, compare error.errors[].code) can mean your earlier call was accepted.
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '5629499534213120'
     *
     * Parameters (optional):
     * @param settlementPercentage [string, default null]: percentage of the settlement account balance to move, as a string between '0' and '100'. Mutually exclusive with settlementAmount. ex: '80'
     * @param settlementAmount [integer, default null]: amount in cents to move from the settlement account. Mutually exclusive with settlementPercentage. ex: 1000000 (R$ 10000.00)
     * @param electronicPercentage [string, default null]: percentage of the electronic account balance to move, as a string between '0' and '100'. Mutually exclusive with electronicAmount. ex: '50'
     * @param electronicAmount [integer, default null]: amount in cents to move from the electronic account. Mutually exclusive with electronicPercentage. ex: 1000000 (R$ 10000.00)
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrInternalRequestScheduler object with updated attributes
     *
     */
    let payload = {
        settlementPercentage: settlementPercentage,
        settlementAmount: settlementAmount,
        electronicPercentage: electronicPercentage,
        electronicAmount: electronicAmount,
    };
    return rest.patchId(resource, id, payload, user);
};
