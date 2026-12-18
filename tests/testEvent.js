const starkinfra = require("../index.js");
const starkcoreError = require("starkcore/starkcore/error.js");
const assert = require("assert");

starkinfra.user = require("./utils/user").exampleProject;


describe("TestEventParse", function(){
    this.timeout(10000);
    it("test_success", async () => {
        content = `{"event": {"attempt": 0, "created": "2026-12-18T19:57:40.294792+00:00", "delivered": null, "deliveredTo": [], "dependencyId": null, "id": "5228530168758272", "log": {"created": "2026-12-18T19:57:38.282416+00:00", "errors": [], "id": "6633057161314304", "request": {"amount": 10000, "cashAmount": 100, "cashierBankCode": "32160637", "cashierType": "merchant", "created": "2026-12-18T19:57:38.247288+00:00", "description": "A Lannister always pays his debts", "disputeId": "", "endToEndId": "E321606372025121822467iUGqgo0011", "externalId": "", "fee": 0, "flow": "in", "id": "4963650352709632", "initiatorTaxId": "", "method": "manual", "priority": "high", "reason": null, "receiverAccountNumber": "00000", "receiverAccountType": "checking", "receiverBankCode": "32160637", "receiverBranchCode": "0001", "receiverKeyId": "", "receiverName": "Arya Stark", "receiverTaxId": "012.345.678-90", "reconciliationId": "", "requested": "", "senderAccountNumber": "00000", "senderAccountType": "checking", "senderBankCode": "32160637", "senderBranchCode": "0000", "senderName": "jamie Lannister", "senderTaxId": "114.126.049-23", "status": "processing", "tags": [], "updated": "2026-12-18T19:57:38.282444+00:00"}, "type": "processing"}, "nextAttemptTime": "2026-12-18T19:57:40.294792+00:00", "subscription": "pix-request.in", "workspaceId": "4828094443552768"}}`;
        valid_signature = "MEQCIDtq/CWQ2krbcfXEGtUBxRFXYav7BrfirVKh7QXTQaHkAiByxS/LmHyLFHBDsmbFz+v6qbIZYgSAcCkrU4I/WYZ36g==";

        let event = await starkinfra.event.parse({
            content: content,
            signature: valid_signature
        });
        assert(event.log.request.amount === 10000);
    });

    it("test_invalid_signature", async () => {
        content = `{"event": {"attempt": 0, "created": "2026-12-18T19:57:40.294792+00:00", "delivered": null, "deliveredTo": [], "dependencyId": null, "id": "5228530168758272", "log": {"created": "2026-12-18T19:57:38.282416+00:00", "errors": [], "id": "6633057161314304", "request": {"amount": 10000, "cashAmount": 100, "cashierBankCode": "32160637", "cashierType": "merchant", "created": "2026-12-18T19:57:38.247288+00:00", "description": "A Lannister always pays his debts", "disputeId": "", "endToEndId": "E321606372025121822467iUGqgo0011", "externalId": "", "fee": 0, "flow": "in", "id": "4963650352709632", "initiatorTaxId": "", "method": "manual", "priority": "high", "reason": null, "receiverAccountNumber": "00000", "receiverAccountType": "checking", "receiverBankCode": "32160637", "receiverBranchCode": "0001", "receiverKeyId": "", "receiverName": "Arya Stark", "receiverTaxId": "012.345.678-90", "reconciliationId": "", "requested": "", "senderAccountNumber": "00000", "senderAccountType": "checking", "senderBankCode": "32160637", "senderBranchCode": "0000", "senderName": "jamie Lannister", "senderTaxId": "114.126.049-23", "status": "processing", "tags": [], "updated": "2026-12-18T19:57:38.282444+00:00"}, "type": "processing"}, "nextAttemptTime": "2026-12-18T19:57:40.294792+00:00", "subscription": "pix-request.in", "workspaceId": "4828094443552768"}}`;
        invalid_signature = "MEYCIQCmFCAn2Z+6qEHmf8paI08Ee5ZJ9+KvLWSS3ddp8+RF3AIhALlK7ltfRvMCXhjS7cy8SPlcSlpQtjBxmhN6ClFC0Tv5";

        try {
            await starkinfra.event.parse({
                content: content,
                signature: invalid_signature
            });
            throw new Error("Oops, signature was accepted!");
        } catch (e) {
            if (!(e instanceof starkcoreError.InvalidSignatureError))
                throw e;
        }
    });

    it("test_malformed_signature", async () => {
        content = `{"event": {"attempt": 0, "created": "2026-12-18T19:57:40.294792+00:00", "delivered": null, "deliveredTo": [], "dependencyId": null, "id": "5228530168758272", "log": {"created": "2026-12-18T19:57:38.282416+00:00", "errors": [], "id": "6633057161314304", "request": {"amount": 10000, "cashAmount": 100, "cashierBankCode": "32160637", "cashierType": "merchant", "created": "2026-12-18T19:57:38.247288+00:00", "description": "A Lannister always pays his debts", "disputeId": "", "endToEndId": "E321606372025121822467iUGqgo0011", "externalId": "", "fee": 0, "flow": "in", "id": "4963650352709632", "initiatorTaxId": "", "method": "manual", "priority": "high", "reason": null, "receiverAccountNumber": "00000", "receiverAccountType": "checking", "receiverBankCode": "32160637", "receiverBranchCode": "0001", "receiverKeyId": "", "receiverName": "Arya Stark", "receiverTaxId": "012.345.678-90", "reconciliationId": "", "requested": "", "senderAccountNumber": "00000", "senderAccountType": "checking", "senderBankCode": "32160637", "senderBranchCode": "0000", "senderName": "jamie Lannister", "senderTaxId": "114.126.049-23", "status": "processing", "tags": [], "updated": "2026-12-18T19:57:38.282444+00:00"}, "type": "processing"}, "nextAttemptTime": "2026-12-18T19:57:40.294792+00:00", "subscription": "pix-request.in", "workspaceId": "4828094443552768"}}`;
        malformed_signature = "something is definitely wrong";

        try {
            await starkinfra.event.parse({
                content: content,
                signature: malformed_signature
            });
            throw new Error("Oops, signature was accepted!");
        } catch (e) {
            if (!(e instanceof starkcoreError.InvalidSignatureError))
                throw e;
        }
    });
});

describe("TestEventQuery", function(){
    this.timeout(10000);
    it("test_success", async () => {
        let events = await starkinfra.event.query({"limit": 5});
        for await (let event of events) {
            assert(typeof event.id == "string");
            attempts = await starkinfra.event.attempt.query({ eventIds: [event.id], limit: 1 });
            if (attempts != null) {
                for await (let attempt of attempts) {
                    attempt = await starkinfra.event.attempt.get(attempt.id);
                    assert(typeof attempt == 'object');
                }
            }
        }
    });
});

describe("TestEventPage", function(){
    this.timeout(10000);
    it("test_success", async () => {
        let ids = [];
        let cursor = null;
        let page = null;
        for (let i = 0; i < 2; i++) {
            [page, cursor] = await starkinfra.event.page({ "limit": 5, "cursor": cursor });
            for await (let entity of page) {
                assert(!ids.includes(entity.id));
                ids.push(entity.id);
            }
            if (cursor == null) {
                break;
            }
        }
    });
});

describe("TestEventInfoGet", function(){
    this.timeout(10000);
    it("test_success", async () => {
        let events = await starkinfra.event.query({"limit": 10});
        for await (let event of events) {
            event = await starkinfra.event.get(event.id);
        }
    });
});

describe("TestEventDelete", function() {
    this.timeout(10000);
    it("test_success", async () => {
        let events = await starkinfra.event.query({"limit": 1});
        for await (let event of events) {
            event = await starkinfra.event.delete(event.id);
        }
    });
});

describe("TestEventSetDelivered", function() {
    this.timeout(10000);
    it("test_success", async () => {
        let events = await starkinfra.event.query({"limit": 1, "isDelivered": false });
        for await (let event of events) {
            event = await starkinfra.event.update(event.id, { "isDelivered": false });
            assert(event.isDelivered ==  false);
        }
    });
});
