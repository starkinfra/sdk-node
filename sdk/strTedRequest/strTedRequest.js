const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrTedRequest extends Resource {
    /**
     *
     * StrTedRequest object
     *
     * @description An STR TED Request is a TED sent to or received from another STR participant.
     * Outbound requests are created with status 'created' and queued for delivery to STR. Follow their progress through the logs.
     * When you initialize a StrTedRequest, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code (ex: 'repeatedExternalId'), never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param amount [integer]: amount in cents. ex: 1234 (= R$ 12.34)
     * @param externalId [string]: unique id of your choice. A repeated externalId is rejected with repeatedExternalId, which makes the call idempotent. After an unknown error, repeat the same externalId when trying again. On repeatedExternalId after a retry, the entity already exists: do not create it again with a new externalId. Call query({externalIds: [...]}) with the batch's externalIds and resend only the missing ones, with their same externalIds. ex: 'my-ted-1'
     * @param senderAccountNumber [string]: account number of the sender. The check digit is accepted after a hyphen and returned concatenated: '76543-8' becomes '765438'. ex: '76543-8'
     * @param senderBranchCode [string]: branch code of the sender. A check digit sent after a hyphen is dropped: '1234-5' becomes '1234'. ex: '1234'
     * @param senderAccountType [string]: account type of the sender. Options: 'checking', 'savings', 'payment', 'salary', 'escrow'
     * @param senderName [string]: full name of the sender. Longer names are truncated to 80 characters, with no error. Accents and characters outside the SPB set are removed. ex: 'Jamie Lannister'
     * @param senderTaxId [string]: CPF or CNPJ of the sender. ex: '012.345.678-90'
     * @param receiverBankCode [string]: bank code (up to 3 digits) or ISPB (8 digits) of the receiving institution. Must be registered at the BCB. It is stored and returned as the ISPB. ex: '341'
     * @param receiverAccountNumber [string]: account number of the receiver. The check digit is accepted after a hyphen and returned concatenated: '12345-6' becomes '123456'. ex: '12345-6'
     * @param receiverBranchCode [string]: branch code of the receiver. A check digit sent after a hyphen is dropped: '0001-5' becomes '0001'. ex: '0001'
     * @param receiverAccountType [string]: account type of the receiver. Options: 'checking', 'savings', 'payment', 'salary', 'escrow'
     * @param receiverName [string]: full name of the receiver. Longer names are truncated to 80 characters, with no error. Accents and characters outside the SPB set are removed. ex: 'Arya Stark'
     * @param receiverTaxId [string]: CPF or CNPJ of the receiver. ex: '123.456.789-09'
     *
     * Parameters (optional):
     * @param description [string, default null]: free text describing the operation. Up to 200 characters. ex: 'Invoice 1234'
     * @param tags [list of strings, default null]: list of strings to tag the entity and filter it later. ex: ['invoice-1234']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the TED request. ex: '5155165527080960'
     * @param status [string]: current status of the TED request. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param senderBankCode [string]: ISPB of the sending institution. ex: '20018183'
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000001'
     * @param endToEndId [string]: STR control number (NumCtrlSTR) that identifies the operation. ex: 'STR20220101000000001'
     * @param flow [string]: direction of the operation. Options: 'in' (received), 'out' (sent)
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param metadata [object]: additional data informed by STR. On judicial TEDs received, it holds courtName, courtCode, courtCaseNumber, authorName and defendantName. Empty otherwise.
     * @param created [string]: creation datetime for the StrTedRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrTedRequest. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    amount, externalId, senderAccountNumber, senderBranchCode, senderAccountType,
                    senderName, senderTaxId, receiverBankCode, receiverAccountNumber, receiverBranchCode,
                    receiverAccountType, receiverName, receiverTaxId, description = null, tags = null,
                    id = null, status = null, senderBankCode = null, bacenId = null, endToEndId = null,
                    flow = null, bankCode = null, metadata = null, created = null, updated = null
                }) {
        super(id);

        this.amount = amount;
        this.externalId = externalId;
        this.senderAccountNumber = senderAccountNumber;
        this.senderBranchCode = senderBranchCode;
        this.senderAccountType = senderAccountType;
        this.senderName = senderName;
        this.senderTaxId = senderTaxId;
        this.receiverBankCode = receiverBankCode;
        this.receiverAccountNumber = receiverAccountNumber;
        this.receiverBranchCode = receiverBranchCode;
        this.receiverAccountType = receiverAccountType;
        this.receiverName = receiverName;
        this.receiverTaxId = receiverTaxId;
        this.description = description;
        this.tags = tags;
        this.status = status;
        this.senderBankCode = senderBankCode;
        this.bacenId = bacenId;
        this.endToEndId = endToEndId;
        this.flow = flow;
        this.bankCode = bankCode;
        this.metadata = metadata;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrTedRequest = StrTedRequest;
let resource = {'class': exports.StrTedRequest, 'name': 'StrTedRequest'};

exports.create = async function (requests, {user} = {}) {
    /**
     *
     * Create StrTedRequests
     *
     * @description Send a list of StrTedRequest objects for creation in the Stark Infra API.
     * After an unknown error (a 500, a network failure or any other status), repeat the call with the same externalIds. A repeated externalId is refused with repeatedExternalId (error.status === 400),
     * which means the entity already exists: never recreate it with a new externalId. Query with the batch's externalIds and resend only the missing ones, with their same externalIds.
     *
     * Parameters (required):
     * @param requests [list of StrTedRequest objects]: list of StrTedRequest objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrTedRequest objects with updated attributes
     *
     */
    return rest.post(resource, requests, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrTedRequest
     *
     * @description Receive a single StrTedRequest object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '5155165527080960'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrTedRequest object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve StrTedRequests
     *
     * @description Receive a generator of StrTedRequest objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5155165527080960', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-ted-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['invoice-1234']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns generator of StrTedRequest objects with updated attributes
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
     * Retrieve paged StrTedRequests
     *
     * @description Receive a list of up to 100 StrTedRequest objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5155165527080960', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-ted-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['invoice-1234']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrTedRequest objects with updated attributes and cursor to retrieve the next page of StrTedRequest objects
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
