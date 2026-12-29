const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrInternalRequest extends Resource {
    /**
     *
     * StrInternalRequest object
     *
     * @description An STR Internal Request moves funds between your own treasury accounts at the BCB: electronic (CCME), settlement (STR) and instant (SPI).
     * The pair of account types determines the STR message used.
     * The senderAccountType and receiverAccountType must be different.
     * When you initialize a StrInternalRequest, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code (ex: 'repeatedExternalId'), never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param amount [integer]: amount in cents. ex: 1234 (= R$ 12.34)
     * @param externalId [string]: unique id of your choice. A repeated externalId is rejected with repeatedExternalId, which makes the call idempotent. After an unknown error, repeat the same externalId when trying again. On repeatedExternalId after a retry, the entity already exists: do not create it again with a new externalId. Call query({externalIds: [...]}) with the batch's externalIds and resend only the missing ones, with their same externalIds. ex: 'my-internal-1'
     * @param senderAccountType [string]: treasury account the funds leave. Options: 'settlement', 'electronic', 'instant'
     * @param receiverAccountType [string]: treasury account the funds enter. Options: 'settlement', 'electronic', 'instant'
     *
     * Parameters (optional):
     * @param description [string, default null]: free text describing the operation. Up to 200 characters. ex: 'Fund instant account'
     * @param tags [list of strings, default null]: list of strings to tag the entity and filter it later. ex: ['treasury']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the internal request. ex: '4786893418053632'
     * @param status [string]: current status of the internal request. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000003'
     * @param endToEndId [string]: STR control number (NumCtrlSTR) that identifies the operation. ex: 'STR20220101000000003'
     * @param flow [string]: direction of the operation. Options: 'in' (received), 'out' (sent)
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param created [string]: creation datetime for the StrInternalRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrInternalRequest. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    amount, externalId, senderAccountType, receiverAccountType, description = null,
                    tags = null, id = null, status = null, bacenId = null, endToEndId = null, flow = null,
                    bankCode = null, created = null, updated = null
                }) {
        super(id);

        this.amount = amount;
        this.externalId = externalId;
        this.senderAccountType = senderAccountType;
        this.receiverAccountType = receiverAccountType;
        this.description = description;
        this.tags = tags;
        this.status = status;
        this.bacenId = bacenId;
        this.endToEndId = endToEndId;
        this.flow = flow;
        this.bankCode = bankCode;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrInternalRequest = StrInternalRequest;
let resource = {'class': exports.StrInternalRequest, 'name': 'StrInternalRequest'};

exports.create = async function (requests, {user} = {}) {
    /**
     *
     * Create StrInternalRequests
     *
     * @description Send a list of StrInternalRequest objects for creation in the Stark Infra API.
     * After an unknown error (a 500, a network failure or any other status), repeat the call with the same externalIds. A repeated externalId is refused with repeatedExternalId (error.status === 400),
     * which means the entity already exists: never recreate it with a new externalId. Query with the batch's externalIds and resend only the missing ones, with their same externalIds.
     *
     * Parameters (required):
     * @param requests [list of StrInternalRequest objects]: list of StrInternalRequest objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrInternalRequest objects with updated attributes
     *
     */
    return rest.post(resource, requests, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrInternalRequest
     *
     * @description Receive a single StrInternalRequest object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '4786893418053632'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrInternalRequest object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve StrInternalRequests
     *
     * @description Receive a generator of StrInternalRequest objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4786893418053632', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-internal-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['treasury']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrInternalRequest objects with updated attributes
     *
     */
    let query = {
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
        ids: ids,
        endToEndIds: endToEndIds,
        externalIds: externalIds,
        tags: tags,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve paged StrInternalRequests
     *
     * @description Receive a list of up to 100 StrInternalRequest objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4786893418053632', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-internal-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['treasury']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrInternalRequest objects with updated attributes and cursor to retrieve the next page of StrInternalRequest objects
     *
     */
    let query = {
        cursor: cursor,
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
        ids: ids,
        endToEndIds: endToEndIds,
        externalIds: externalIds,
        tags: tags,
    };
    return rest.getPage(resource, query, user);
};
