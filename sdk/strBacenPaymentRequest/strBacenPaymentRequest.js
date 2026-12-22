const rest = require('../utils/rest.js');
const check = require('starkcore').check;
const Resource = require('starkcore').Resource;


class StrBacenPaymentRequest extends Resource {
    /**
     *
     * StrBacenPaymentRequest object
     *
     * @description An STR Bacen Payment Request is a charge the BCB issues to your institution.
     * It is created by inbound STR messages, so the resource is read only. Pay it through StrBacenPayment.
     *
     * Attributes (return-only):
     * @param id [string]: unique id of the Bacen payment request. ex: '5981626624917504'
     * @param amount [integer]: amount in cents. ex: 12050 (= R$ 120.50)
     * @param bacenId [string]: unique operation number (NUOp) of the STR message that carried the operation. ex: '20018183202201010000007'
     * @param endToEndId [string]: SLB control number (NumCtrlSLB) that identifies the charge. Use it as the originalEndToEndId to pay it. ex: 'SLB20220101000000007'
     * @param referenceId [string]: SLB control number of the original operation the charge refers to (NumCtrlSLBOr), when informed.
     * @param referenceTaxId [string]: CNPJ of the agreement holder (CNPJConv), when informed.
     * @param due [string]: due date of the charge, informed by the BCB, as the end of the due day. ex: '2022-01-10T23:59:59.999999+00:00'
     * @param description [string]: free text describing the operation. ex: 'STR fee'
     * @param reason [string]: reason for the charge. Options: 'financialStrFee', 'nonFinancialStrFee', 'settlementBacenFee', 'sisbacenSettlementFee', 'nonFinancialSisbacenFee', 'other'
     * @param accountNumber [string]: number of the account to be debited, when informed.
     * @param accountType [string]: type of the account to be debited, when informed.
     * @param branchCode [string]: branch code of the account to be debited, when informed.
     * @param bankCode [string]: ISPB of your institution. ex: '20018183'
     * @param taxId [string]: CPF or CNPJ of the debited client, when informed. ex: '20.018.183/0001-80'
     * @param status [string]: current status of the Bacen payment request. Options: 'created', 'canceled'
     * @param created [string]: creation datetime for the StrBacenPaymentRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     * @param updated [string]: latest update datetime for the StrBacenPaymentRequest. ex: '2022-01-01T00:00:00.000000+00:00'
     *
     */
    constructor({
                    id = null, amount = null, bacenId = null, endToEndId = null, referenceId = null,
                    referenceTaxId = null, due = null, description = null, reason = null, accountNumber = null,
                    accountType = null, branchCode = null, bankCode = null, taxId = null, status = null,
                    created = null, updated = null
                }) {
        super(id);

        this.amount = amount;
        this.bacenId = bacenId;
        this.endToEndId = endToEndId;
        this.referenceId = referenceId;
        this.referenceTaxId = referenceTaxId;
        this.due = check.datetime(due);
        this.description = description;
        this.reason = reason;
        this.accountNumber = accountNumber;
        this.accountType = accountType;
        this.branchCode = branchCode;
        this.bankCode = bankCode;
        this.taxId = taxId;
        this.status = status;
        this.created = check.datetime(created);
        this.updated = check.datetime(updated);
    }
}

exports.StrBacenPaymentRequest = StrBacenPaymentRequest;
let resource = {'class': exports.StrBacenPaymentRequest, 'name': 'StrBacenPaymentRequest'};

exports.get = async function (id, {user} = {}) {
    /**
     *
     * Retrieve a specific StrBacenPaymentRequest
     *
     * @description Receive a single StrBacenPaymentRequest object previously received in the Stark Infra API by its id
     *
     * Parameters (required):
     * @param id [string]: object unique id. ex: '5981626624917504'
     *
     * Parameters (optional):
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call
     *
     * Return:
     * @returns StrBacenPaymentRequest object with updated attributes
     *
     */
    return rest.getId(resource, id, user);
};

exports.query = async function ({limit, after, before, status, ids, endToEndIds, user} = {}) {
    /**
     *
     * Retrieve StrBacenPaymentRequests
     *
     * @description Receive a generator of StrBacenPaymentRequest objects previously received in the Stark Infra API
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of objects to be retrieved. Unlimited if null. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'canceled'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5981626624917504', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: SLB control numbers to filter retrieved objects. Max = 100. ex: ['SLB20220101000000007']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrBacenPaymentRequest objects with updated attributes
     *
     */
    let query = {
        limit: limit,
        after: check.date(after),
        before: check.date(before),
        status: status,
        ids: ids,
        endToEndIds: endToEndIds,
    };
    return rest.getList(resource, query, user);
};

exports.page = async function ({cursor, limit, after, before, status, ids, endToEndIds, user} = {}) {
    /**
     *
     * Retrieve paged StrBacenPaymentRequests
     *
     * @description Receive a list of up to 100 StrBacenPaymentRequest objects previously received in the Stark Infra API and the cursor to the next page.
     * Use this function instead of query if you want to manually page your requests.
     *
     * Parameters (optional):
     * @param cursor [string, default null]: cursor returned on the previous page function call
     * @param limit [integer, default 100]: maximum number of objects to be retrieved. Max = 100. ex: 35
     * @param after [Date or string, default null]: date filter for objects created after a specified date. ex: new Date(2022, 0, 1) or '2022-01-01'
     * @param before [Date or string, default null]: date filter for objects created before a specified date. ex: new Date(2022, 0, 2) or '2022-01-02'
     * @param status [list of strings, default null]: filter for status of retrieved objects. Options: 'created', 'canceled'
     * @param ids [list of strings, default null]: list of ids to filter retrieved objects. Max = 100. ex: ['5981626624917504', '5718398139318272']
     * @param endToEndIds [list of strings, default null]: SLB control numbers to filter retrieved objects. Max = 100. ex: ['SLB20220101000000007']
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns list of StrBacenPaymentRequest objects with updated attributes and cursor to retrieve the next page of StrBacenPaymentRequest objects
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
    };
    return rest.getPage(resource, query, user);
};
