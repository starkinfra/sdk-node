const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrJudicialRequest extends Resource {
    /**
     *
     * StrJudicialRequest object
     *
     * @description An STR Judicial Request settles a judicial deposit ordered by a court decision.
     * When you initialize a StrJudicialRequest, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code (ex: 'repeatedExternalId'), never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param amount [integer]: amount in cents. ex: 1234 (= R$ 12.34)
     * @param externalId [string]: unique id of your choice. A repeated externalId is rejected with repeatedExternalId, which makes the call idempotent. After an unknown error, repeat the same externalId when trying again. On repeatedExternalId after a retry, the entity already exists: do not create it again with a new externalId. Call query({externalIds: [...]}) with the batch's externalIds and resend only the missing ones, with their same externalIds. ex: 'my-judicial-1'
     * @param reconciliationId [string]: judicial identifier of the court order. Alphanumeric, up to 18 characters. ex: '0001234567890'
     * @param senderName [string]: full name of the sender. Longer names are truncated to 80 characters, with no error. Accents and characters outside the SPB set are removed. ex: 'Jamie Lannister'
     * @param senderTaxId [string]: CPF or CNPJ of the sender. ex: '012.345.678-90'
     * @param receiverBankCode [string]: bank code (up to 3 digits) or ISPB (8 digits) of the receiving institution. Must be registered at the BCB. It is stored and returned as the ISPB. ex: '001'
     *
     * Parameters (optional):
     * @param senderAccountNumber [string, default null]: account number of the sender. The check digit is accepted after a hyphen and returned concatenated: '76543-8' becomes '765438'. ex: '76543-8'
     * @param senderBranchCode [string, default null]: branch code of the sender. A check digit sent after a hyphen is dropped: '1234-5' becomes '1234'. ex: '1234'
     * @param senderAccountType [string, default null]: account type of the sender. Options: 'checking', 'savings', 'payment', 'salary', 'escrow'
     * @param description [string, default null]: free text describing the operation. Up to 200 characters. ex: 'Court order 0001234'
     * @param tags [list of strings, default null]: list of strings to tag the entity and filter it later. ex: ['court-order']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the judicial request. ex: '4520103478542336'
     * @param status [string]: current status of the judicial request. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param senderBankCode [string]: ISPB of the sending institution. ex: '20018183'
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000006'
     * @param endToEndId [string]: STR control number (NumCtrlSTR) that identifies the operation. ex: 'STR20220101000000006'
     * @param flow [string]: direction of the operation. Always 'out' (sent)
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param created [string]: creation datetime for the StrJudicialRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrJudicialRequest. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    amount, externalId, reconciliationId, senderName, senderTaxId, receiverBankCode,
                    senderAccountNumber = null, senderBranchCode = null, senderAccountType = null,
                    description = null, tags = null, id = null, status = null, senderBankCode = null,
                    bacenId = null, endToEndId = null, flow = null, bankCode = null, created = null,
                    updated = null
                }) {
        super(id);

        this.amount = amount;
        this.externalId = externalId;
        this.reconciliationId = reconciliationId;
        this.senderName = senderName;
        this.senderTaxId = senderTaxId;
        this.receiverBankCode = receiverBankCode;
        this.senderAccountNumber = senderAccountNumber;
        this.senderBranchCode = senderBranchCode;
        this.senderAccountType = senderAccountType;
        this.description = description;
        this.tags = tags;
        this.status = status;
        this.senderBankCode = senderBankCode;
        this.bacenId = bacenId;
        this.endToEndId = endToEndId;
        this.flow = flow;
        this.bankCode = bankCode;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrJudicialRequest = StrJudicialRequest;
let resource = {'class': exports.StrJudicialRequest, 'name': 'StrJudicialRequest'};

exports.create = async function (requests, {user} = {}) {
    /**
     *
     * Create StrJudicialRequests
     *
     * @description Send a list of StrJudicialRequest objects for creation in the Stark Infra API.
     * After an unknown error (a 500, a network failure or any other status), repeat the call with the same externalIds. A repeated externalId is refused with repeatedExternalId (error.status === 400),
     * which means the entity already exists: never recreate it with a new externalId. Query with the batch's externalIds and resend only the missing ones, with their same externalIds.
     *
     * Parameters (required):
     * @param requests [list of StrJudicialRequest objects]: list of StrJudicialRequest objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrJudicialRequest objects with updated attributes
     *
     */
    return rest.post(resource, requests, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrJudicialRequest
     *
     * @description Receive a single StrJudicialRequest object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '4520103478542336'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrJudicialRequest object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve StrJudicialRequests
     *
     * @description Receive a generator of StrJudicialRequest objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4520103478542336', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-judicial-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['court-order']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrJudicialRequest objects with updated attributes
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
     * Retrieve paged StrJudicialRequests
     *
     * @description Receive a list of up to 100 StrJudicialRequest objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['4520103478542336', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-judicial-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['court-order']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrJudicialRequest objects with updated attributes and cursor to retrieve the next page of StrJudicialRequest objects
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
