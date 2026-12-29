const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrInstitutionReversal extends Resource {
    /**
     *
     * StrInstitutionReversal object
     *
     * @description An STR Institution Reversal returns, fully or partially, an Institution Request your institution received. It is also created when another participant reverses an Institution Request you sent.
     * When you initialize a StrInstitutionReversal, the entity will not be automatically
     * created in the Stark Infra API. The 'create' function sends the objects
     * to the Stark Infra API and returns the list of created objects.
     * A refusal is an error with error.status === 400 and an errors list: compare error.errors[].code (ex: 'repeatedExternalId'), never the message. A 500 arrives as InternalServerError; any other status, or a network failure, arrives as the raw AxiosError, with the status in error.response.status.
     *
     * Parameters (required):
     * @param amount [integer]: amount in cents. ex: 1234 (= R$ 12.34)
     * @param externalId [string]: unique id of your choice. A repeated externalId is rejected with repeatedExternalId, which makes the call idempotent. After an unknown error, repeat the same externalId when trying again. On repeatedExternalId after a retry, the entity already exists: do not create it again with a new externalId. Call query({externalIds: [...]}) with the batch's externalIds and resend only the missing ones, with their same externalIds. ex: 'my-reversal-1'
     * @param endToEndId [string]: end-to-end id of the received operation being reversed. ex: 'STR20220101000000001'
     * @param reason [string]: reason for the reversal. Options: 'accountClosed', 'invalidAccount', 'invalidTaxId', 'invalidOperation', 'invalidOwnership', 'invalidAmount', 'difference', 'fraud', 'invalidJudicialDeposit', 'outOfTime', 'invalidContractId', 'duplicatedAmount', 'terrorism', 'invalidDocument', 'nationalTreasure', 'bankOrder', 'invalidReversal', 'invalidCollectionDocument', 'invalidDirectDeposit', 'taxPaymentReversal', 'collectionDifference', 'notWithdrawn', 'blockedTaxId', 'invalidCurrency', 'invalidBoletoAmount', 'expiredBoleto', 'invalidBarcodeDocument', 'creditedAccountLimited', 'invalidBarcode', 'boletoAlreadyPaid', 'boletoAlreadyPaidToday', 'userRequested', 'invalidBoletoDiscount', 'invalidPayment', 'invalidReceiver', 'invalidReceiverTaxId', 'invalidSenderTaxId', 'boletoNotSent', 'protestedBoleto', 'invalidBoleto', 'boletoDoesNotExist', 'invalidAccountForOperation'
     *
     * Parameters (optional):
     * @param description [string, default null]: free text describing the operation. Up to 200 characters. ex: 'Wrong account'
     * @param tags [list of strings, default null]: list of strings to tag the entity and filter it later. ex: ['reversals']
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the institution reversal. ex: '6280549418565632'
     * @param status [string]: current status of the institution reversal. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param senderBankCode [string]: ISPB of the sending institution. ex: '20018183'
     * @param receiverBankCode [string]: ISPB of the receiving institution. ex: '60701190'
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000002'
     * @param returnId [string]: STR control number (NumCtrlSTR) assigned to the reversal itself. ex: 'STR20220101000000002'
     * @param flow [string]: direction of the operation. Options: 'in' (received), 'out' (sent)
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param created [string]: creation datetime for the StrInstitutionReversal. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrInstitutionReversal. ex: '2022-01-01T00:00:02.000000+00:00'
     *
     */
    constructor({
                    amount, externalId, endToEndId, reason, description = null, tags = null, id = null,
                    status = null, senderBankCode = null, receiverBankCode = null, bacenId = null,
                    returnId = null, flow = null, bankCode = null, created = null, updated = null
                }) {
        super(id);

        this.amount = amount;
        this.externalId = externalId;
        this.endToEndId = endToEndId;
        this.reason = reason;
        this.description = description;
        this.tags = tags;
        this.status = status;
        this.senderBankCode = senderBankCode;
        this.receiverBankCode = receiverBankCode;
        this.bacenId = bacenId;
        this.returnId = returnId;
        this.flow = flow;
        this.bankCode = bankCode;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrInstitutionReversal = StrInstitutionReversal;
let resource = {'class': exports.StrInstitutionReversal, 'name': 'StrInstitutionReversal'};

exports.create = async function (reversals, {user} = {}) {
    /**
     *
     * Create StrInstitutionReversals
     *
     * @description Send a list of StrInstitutionReversal objects for creation in the Stark Infra API.
     * After an unknown error (a 500, a network failure or any other status), repeat the call with the same externalIds. A repeated externalId is refused with repeatedExternalId (error.status === 400),
     * which means the entity already exists: never recreate it with a new externalId. Query with the batch's externalIds and resend only the missing ones, with their same externalIds.
     *
     * Parameters (required):
     * @param reversals [list of StrInstitutionReversal objects]: list of StrInstitutionReversal objects to be created in the API
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns list of StrInstitutionReversal objects with updated attributes
     *
     */
    return rest.post(resource, reversals, user);
};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrInstitutionReversal
     *
     * @description Receive a single StrInstitutionReversal object previously created in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '6280549418565632'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrInstitutionReversal object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, externalIds, tags, user} = {}) {
    /**
     *
     * Retrieve StrInstitutionReversals
     *
     * @description Receive a generator of StrInstitutionReversal objects previously created in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['6280549418565632', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-reversal-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['reversals']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrInstitutionReversal objects with updated attributes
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
     * Retrieve paged StrInstitutionReversals
     *
     * @description Receive a list of up to 100 StrInstitutionReversal objects previously created in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your reversals.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'processing', 'pending', 'canceled', 'success', 'failed'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['6280549418565632', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: STR control numbers to filter retrieved objects. Max = 100. ex: ['STR20220101000000001']
     * @param externalIds [list of strings, default null]: list of external ids to filter retrieved objects. Max = 100. ex: ['my-reversal-1']
     * @param tags [list of strings, default null]: tags to filter retrieved objects. ex: ['reversals']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrInstitutionReversal objects with updated attributes and cursor to retrieve the next page of StrInstitutionReversal objects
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
