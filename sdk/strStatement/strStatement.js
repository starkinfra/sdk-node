const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrStatement extends Resource {
    /**
     *
     * StrStatement object
     *
     * @description An STR Statement is the statement of one of your treasury accounts at the BCB for a given movement date.
     * It is created with status 'created' and filled asynchronously as STR returns its chunks.
     * Once it reaches 'success', download it with csv or chunk.
     * When you initialize a StrStatement, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the object
     * to the Stark Infra API and returns the created object.
     * The SDK validates nothing in the window: the API checks it (same movement date, not in the future).
     *
     * Parameters (required):
     * @param type [string]: treasury account to be reported. Options: 'settlement', 'electronic'
     * @param after [Date or string]: start of the window, in ISO 8601. A Date is sent as UTC with milliseconds and the +00:00 offset ('2022-01-01T00:00:00.000+00:00'), and a string is sent as given. The examples of the API reference use '2022-01-01T00:00:00+00:00'. ex: new Date(Date.UTC(2022, 0, 1, 0, 0, 0)) or '2022-01-01T00:00:00+00:00'
     * @param before [Date or string]: end of the window, in ISO 8601. Formatted like after. ex: new Date(Date.UTC(2022, 0, 1, 23, 59, 59)) or '2022-01-01T23:59:59+00:00'
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the statement. ex: '9902000000000001'
     * @param status [string]: current status of the statement. Options: 'created', 'processing', 'success', 'failed'
     * @param initialBalance [integer]: balance in cents at the start of the window. null until the statement is filled. ex: 199998765432
     * @param finalBalance [integer]: balance in cents at the end of the window. null until the statement is filled. ex: 200003838226
     * @param transactionCount [integer]: number of transactions in the statement. ex: 1428
     * @param chunkCount [integer]: number of chunks the statement was split into. ex: 3
     * @param created [string]: creation datetime for the StrStatement. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrStatement. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    type, after, before, id = null, status = null, initialBalance = null,
                    finalBalance = null, transactionCount = null, chunkCount = null,
                    created = null, updated = null
                }) {
        super(id);

        this.type = type;
        this.after = check.datetime(after);
        this.before = check.datetime(before);
        this.status = status;
        this.initialBalance = initialBalance;
        this.finalBalance = finalBalance;
        this.transactionCount = transactionCount;
        this.chunkCount = chunkCount;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrStatement = StrStatement;
let resource = {'class': exports.StrStatement, 'name': 'StrStatement'};

exports.create = async function (statement, {user} = {}) {
    /**
     *
     * Create a StrStatement
     *
     * @description Ask STR for the statement of one treasury account over a time window.
     * The statement is sent as given, with no rebuild and no validation: the API checks the window and refuses it
     * (error.status === 400, compare error.errors[].code) when it is missing, is not on a single movement date or is in the future.
     * StrStatement has no externalId: after a failure other than a 400, query the statements before creating again.
     * A Date inside a StrStatement is sent as UTC with milliseconds and +00:00 ('2022-01-01T00:00:00.000+00:00').
     * A Date inside a plain object goes through JSON, with milliseconds and Z ('2022-01-01T00:00:00.000Z').
     * A string is sent as given. Whether the API accepts milliseconds or Z is not stated by the API reference: its examples use '2022-01-01T00:00:00+00:00'.
     *
     * Parameters (required):
     * @param statement [StrStatement object or object]: StrStatement object (type, after, before) to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrStatement object with updated attributes
     *
     */
    return rest.postSingle(resource, statement, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrStatement
     *
     * @description Receive a single StrStatement object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '9902000000000001'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrStatement object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, user} = {}) {
    /**
     *
     * Retrieve StrStatements
     *
     * @description Receive a generator of StrStatement objects previously created in the Stark Infra API, most recent first
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns generator of StrStatement objects with updated attributes
     *
     */
    let query = {
        limit: limit,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, user} = {}) {
    /**
     *
     * Retrieve paged StrStatements
     *
     * @description Receive a list of up to 100 StrStatement objects previously created in the Stark Infra API, most recent first, and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrStatement objects with updated attributes and cursor to retrieve the next page of StrStatement objects
     *
     */
    let query = {
        cursor: cursor,
        limit: limit,
    };
    return rest.getPage(resource, query, user);
};

exports.csv = async function (id, {user} = {}) {
    /**
     *
     * Download a StrStatement as .csv
     *
     * @description Get every chunk of a StrStatement concatenated into a single gzipped CSV attachment. The header row of each chunk after the first is stripped.
     * The StrStatement must have reached status 'success'. The bytes are returned exactly as received.
     * A 400 or 404 whose JSON body carries an errors list arrives as InputErrors (error.status is 400 or 404, compare error.errors[].code); any other 400 or 404 body makes the Core throw without a status (a SyntaxError for a non-JSON body).
     * A 500 arrives as InternalServerError. Any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '9902000000000001'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns Buffer with the StrStatement as a .csv file, gzip-compressed, or plain CSV when the response came with Content-Encoding: gzip, which the SDK's HTTP client (axios) decodes, exactly as received
     *
     */
    return rest.getContent(resource, id, user, null, 'csv');
};

exports.chunk = async function (id, number, {user} = {}) {
    /**
     *
     * Download one chunk of a StrStatement
     *
     * @description Get a single gzipped chunk of a StrStatement. Chunks are numbered from 1 up to the StrStatement's chunkCount.
     * The StrStatement must have reached status 'success'. The bytes are returned exactly as received.
     * A 400 or 404 whose JSON body carries an errors list arrives as InputErrors (error.status is 400 or 404, compare error.errors[].code); any other 400 or 404 body makes the Core throw without a status (a SyntaxError for a non-JSON body).
     * A 500 arrives as InternalServerError. Any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '9902000000000001'
     * @param number [integer]: chunk number, from 1 up to the StrStatement's chunkCount. ex: 1
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns Buffer with one chunk of the StrStatement in .csv format, gzip-compressed, or plain CSV when the response came with Content-Encoding: gzip, which the SDK's HTTP client (axios) decodes, exactly as received
     *
     */
    return rest.getContent(resource, id, user, null, `chunk/${number}`);
};
