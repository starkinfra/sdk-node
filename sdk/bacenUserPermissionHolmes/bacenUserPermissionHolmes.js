const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class BacenUserPermissionHolmes extends Resource {
    /**
     *
     * BacenUserPermissionHolmes object
     *
     * @description A BacenUserPermissionHolmes queries the permissions a tax id holds at the BCB.
     * It is created with status 'created' and resolved asynchronously; the answer lands in status, result and permissions.
     * When you initialize a BacenUserPermissionHolmes, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code, never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     * The query has no externalId, so there is no idempotent retry: after a failure other than a 400, query by a tag unique to the call before calling again.
     *
     * Parameters (required):
     * @param taxId [string]: CPF or CNPJ to be queried. ex: '012.345.678-90'
     *
     * Parameters (optional):
     * @param tags [list of strings, default null]: list of strings for reference when searching for BacenUserPermissionHolmes. ex: ['onboarding-check-0001']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the permission query. ex: '5203062548709376'
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param status [string]: current status of the query. Options: 'created', 'solving', 'solved', 'failed'
     * @param result [string]: whether the BCB found the tax id. Options: 'found', 'notFound'. Empty until the query is solved.
     * @param permissions [list of objects]: permissions returned by the BCB, kept exactly as the API sends them. Each item has a 'type' ('account', 'representative') and a 'result' ('allowed', 'notAllowed'). ex: [{type: 'account', result: 'allowed'}]
     * @param created [string]: creation datetime for the BacenUserPermissionHolmes. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the BacenUserPermissionHolmes. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    taxId, tags = null, id = null, bankCode = null, status = null, result = null,
                    permissions = null, created = null, updated = null
                }) {
        super(id);

        this.taxId = taxId;
        this.tags = tags;
        this.bankCode = bankCode;
        this.status = status;
        this.result = result;
        this.permissions = permissions;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.BacenUserPermissionHolmes = BacenUserPermissionHolmes;
let resource = {'class': exports.BacenUserPermissionHolmes, 'name': 'BacenUserPermissionHolmes'};

exports.create = async function (holmes, {user} = {}) {
    /**
     *
     * Create BacenUserPermissionHolmes
     *
     * @description Send a list of BacenUserPermissionHolmes objects for creation in the Stark Infra API.
     * There is no externalId. After a failure other than a 400 (a 500, a network failure or any other status), the answer may have been lost: send a tag unique to the call and query by it before calling again.
     *
     * Parameters (required):
     * @param holmes [list of BacenUserPermissionHolmes objects]: list of BacenUserPermissionHolmes objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of BacenUserPermissionHolmes objects with updated attributes
     *
     */
    return rest.post(resource, holmes, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific BacenUserPermissionHolmes
     *
     * @description Receive a single BacenUserPermissionHolmes object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '5203062548709376'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns BacenUserPermissionHolmes object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, tags, user} = {}) {
    /**
     *
     * Retrieve BacenUserPermissionHolmes
     *
     * @description Receive a generator of BacenUserPermissionHolmes objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'solving', 'solved', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5203062548709376', '5718398139318272']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['onboarding-check-0001']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of BacenUserPermissionHolmes objects with updated attributes
     *
     */
    let query = {
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
        ids: ids,
        tags: tags,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, after, before, status, ids, tags, user} = {}) {
    /**
     *
     * Retrieve paged BacenUserPermissionHolmes
     *
     * @description Receive a list of up to 100 BacenUserPermissionHolmes objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'solving', 'solved', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5203062548709376', '5718398139318272']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['onboarding-check-0001']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of BacenUserPermissionHolmes objects with updated attributes and cursor to retrieve the next page of BacenUserPermissionHolmes objects
     *
     */
    let query = {
        cursor: cursor,
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
        ids: ids,
        tags: tags,
    };
    return rest.getPage(resource, query, user);
};
