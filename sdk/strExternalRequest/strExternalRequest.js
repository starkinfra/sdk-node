const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrExternalRequest extends Resource {
    /**
     *
     * StrExternalRequest object
     *
     * @description An STR External Request moves funds between your settlement account at the BCB and a client account held at another institution.
     * When you initialize a StrExternalRequest, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code (ex: 'repeatedExternalId'), never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param amount [integer]: amount in cents. ex: 1234 (= R$ 12.34)
     * @param externalId [string]: unique id of your choice. A repeated externalId is rejected with repeatedExternalId, which makes the call idempotent. After an unknown error, repeat the same externalId when trying again. On repeatedExternalId after a retry, the entity already exists: do not create it again with a new externalId. Call query({externalIds: [...]}) with the batch's externalIds and resend only the missing ones, with their same externalIds. ex: 'my-external-1'
     * @param bankCode [string]: bank code (up to 3 digits) or ISPB (8 digits) of the institution that holds the client account. Must be registered at the BCB. It is stored as the receiverBankCode, in ISPB. On returned entities, bankCode is your institution's ISPB and the destination is in receiverBankCode: never rebuild a request from a returned entity's bankCode. ex: '341'
     * @param accountNumber [string]: account number of the client account. The check digit is accepted after a hyphen and returned concatenated: '12345-6' becomes '123456'. ex: '12345-6'
     * @param branchCode [string]: branch code of the client account. A check digit sent after a hyphen is dropped: '0001-5' becomes '0001'. ex: '0001'
     * @param accountType [string]: account type of the client account. Options: 'checking', 'savings', 'payment', 'salary', 'escrow'
     * @param name [string]: full name of the client account holder. Longer names are truncated to 80 characters, with no error. Accents and characters outside the SPB set are removed. ex: 'Stark Bank S.A.'
     * @param taxId [string]: CPF or CNPJ of the client account holder. ex: '20.018.183/0001-80'
     *
     * Parameters (optional):
     * @param description [string, default null]: free text describing the operation. Up to 200 characters. ex: 'Treasury withdrawal'
     * @param tags [list of strings, default null]: list of strings to tag the entity and filter it later. ex: ['treasury']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the external request. ex: '6613931466260480'
     * @param status [string]: current status of the external request. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param senderBankCode [string]: ISPB of the sending institution. ex: '20018183'
     * @param receiverBankCode [string]: ISPB of the receiving institution. ex: '60701190'
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000004'
     * @param endToEndId [string]: STR control number (NumCtrlSTR) that identifies the operation. ex: 'STR20220101000000004'
     * @param flow [string]: direction of the operation. Options: 'in' (received), 'out' (sent)
     * @param bankCode [string]: ISPB of your institution. Overwrites the bankCode sent on creation; the destination is in receiverBankCode. ex: '20018183'
     * @param created [string]: creation datetime for the StrExternalRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrExternalRequest. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    amount, externalId, bankCode, accountNumber, branchCode, accountType, name, taxId,
                    description = null, tags = null, id = null, status = null, senderBankCode = null,
                    receiverBankCode = null, bacenId = null, endToEndId = null, flow = null, created = null,
                    updated = null
                }) {
        super(id);

        this.amount = amount;
        this.externalId = externalId;
        this.bankCode = bankCode;
        this.accountNumber = accountNumber;
        this.branchCode = branchCode;
        this.accountType = accountType;
        this.name = name;
        this.taxId = taxId;
        this.description = description;
        this.tags = tags;
        this.status = status;
        this.senderBankCode = senderBankCode;
        this.receiverBankCode = receiverBankCode;
        this.bacenId = bacenId;
        this.endToEndId = endToEndId;
        this.flow = flow;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrExternalRequest = StrExternalRequest;
let resource = {'class': exports.StrExternalRequest, 'name': 'StrExternalRequest'};

exports.create = async function (requests, {user} = {}) {
    /**
     *
     * Create StrExternalRequests
     *
     * @description Send a list of StrExternalRequest objects for creation in the Stark Infra API.
     * After an unknown error (a 500, a network failure or any other status), repeat the call with the same externalIds. A repeated externalId is refused with repeatedExternalId (error.status === 400),
     * which means the entity already exists: never recreate it with a new externalId. Query with the batch's externalIds and resend only the missing ones, with their same externalIds.
     *
     * Parameters (required):
     * @param requests [list of StrExternalRequest objects]: list of StrExternalRequest objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrExternalRequest objects with updated attributes
     *
     */
    return rest.post(resource, requests, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrExternalRequest
     *
     * @description Receive a single StrExternalRequest object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '6613931466260480'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrExternalRequest object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve StrExternalRequests
     *
     * @description Receive a generator of StrExternalRequest objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['6613931466260480', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-external-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['treasury']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrExternalRequest objects with updated attributes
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
     * Retrieve paged StrExternalRequests
     *
     * @description Receive a list of up to 100 StrExternalRequest objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['6613931466260480', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-external-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['treasury']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrExternalRequest objects with updated attributes and cursor to retrieve the next page of StrExternalRequest objects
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
