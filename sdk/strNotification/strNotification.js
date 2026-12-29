const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrNotification extends Resource {
    /**
     *
     * StrNotification object
     *
     * @description An STR Notification is an operational event STR publishes to your institution: session opening and closing,
     * published balances, time grid updates, participant updates and general communications.
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the notification. ex: '4644337115725824'
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param type [string]: type of the event. Options: 'strOpen', 'strClose', 'strBalance', 'gridUpdate', 'participantUpdate', 'generalCommunication'
     * @param description [string]: description of the event. ex: 'STR session opened'
     * @param metadata [object]: event-specific data, such as the published balance on strBalance notifications.
     * @param referenceDate [string]: movement date the event refers to. ex: '2022-01-01'
     * @param created [string]: creation datetime for the StrNotification. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrNotification. ex: '2022-01-01T00:00:00.000000+00:00'
     *
     */
    constructor({
                    id = null, bankCode = null, type = null, description = null, metadata = null,
                    referenceDate = null, created = null, updated = null
                }) {
        super(id);

        this.bankCode = bankCode;
        this.type = type;
        this.description = description;
        this.metadata = metadata;
        this.referenceDate = check.date(referenceDate);
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrNotification = StrNotification;
let resource = {'class': exports.StrNotification, 'name': 'StrNotification'};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrNotification
     *
     * @description Receive a single StrNotification object previously received in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '4644337115725824'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrNotification object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, ids, referenceDate, types, user} = {}) {
    /**
     *
     * Retrieve StrNotifications
     *
     * @description Receive a generator of StrNotification objects previously received in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4644337115725824', '5981626624917504']
     * @param referenceDate [Date or string, default null]: filter by the movement date the events refer to. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param types [list of strings, default null]: filter by notification types. Options: 'strOpen', 'strClose', 'strBalance', 'gridUpdate', 'participantUpdate', 'generalCommunication'
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrNotification objects with updated attributes
     *
     */
    let query = {
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        ids: ids,
        referenceDate: check.date(referenceDate),
        types: types,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, after, before, ids, referenceDate, types, user} = {}) {
    /**
     *
     * Retrieve paged StrNotifications
     *
     * @description Receive a list of up to 100 StrNotification objects previously received in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4644337115725824', '5981626624917504']
     * @param referenceDate [Date or string, default null]: filter by the movement date the events refer to. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param types [list of strings, default null]: filter by notification types. Options: 'strOpen', 'strClose', 'strBalance', 'gridUpdate', 'participantUpdate', 'generalCommunication'
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrNotification objects with updated attributes and cursor to retrieve the next page of StrNotification objects
     *
     */
    let query = {
        cursor: cursor,
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        ids: ids,
        referenceDate: check.date(referenceDate),
        types: types,
    };
    return rest.getPage(resource, query, user);
};
