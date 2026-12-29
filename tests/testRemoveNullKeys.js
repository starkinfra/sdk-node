const assert = require('assert');
const starkcore = require('starkcore');
const starkinfra = require('../index.js');

function assertNoNullValues(value, path = 'entity') {
    if (value === null || value === undefined)
        throw new Error(`${path} is ${value}`);
    if (Array.isArray(value)) {
        value.forEach((item, index) => assertNoNullValues(item, `${path}[${index}]`));
        return;
    }
    if (typeof value === 'object' && !(value instanceof Date)) {
        Object.entries(value).forEach(([key, child]) => {
            if (child === null || child === undefined)
                throw new Error(`${path}.${key} is ${child}`);
            assertNoNullValues(child, `${path}.${key}`);
        });
    }
}

describe('TestRemoveNullKeys', function(){
    it('test_success', () => {
        const note = new starkinfra.CreditNote({
            templateId: '5706627130851328',
            name: 'Empresa Teste',
            taxId: '00.000.000/0001-00',
            amount: 100000,
            scheduled: '2049-06-07',
            externalId: 'repro-001',
            streetLine1: 'Av Paulista, 1000',
            streetLine2: '',
            district: 'Bela Vista',
            city: 'Sao Paulo',
            stateCode: 'SP',
            zipCode: '01310-100',
            invoices: [{
                amount: 51000,
                due: '2049-06-16',
                descriptions: [{key: 'a', value: 'b'}],
                discounts: [{percentage: 5, due: '2049-06-16'}],
            }],
            payment: {
                name: 'Empresa Teste',
                taxId: '00.000.000/0001-00',
                bankCode: '60701190',
                branchCode: '1234',
                accountNumber: '123456',
                accountType: 'checking',
            },
            paymentType: 'transfer',
            signers: [{name: 'Empresa Teste', contact: 'https://example.com/webhook', method: 'server'}],
            rules: [{key: 'invoiceCreationMode', value: 'instant'}],
        });

        assert(note.invoices[0] instanceof starkcore.SubResource);
        assert(note.rules[0] instanceof starkcore.SubResource);

        starkcore.api.removeNullKeys(note);

        assertNoNullValues(note);
        assert.deepStrictEqual(
            Object.keys(note.invoices[0]).sort(),
            ['amount', 'descriptions', 'discounts', 'due']
        );
        assert.deepStrictEqual(note.invoices[0].descriptions, [{key: 'a', value: 'b'}]);
        assert.deepStrictEqual(note.invoices[0].discounts, [{percentage: 5, due: '2049-06-16'}]);
        assert.deepStrictEqual(Object.keys(note.rules[0]).sort(), ['key', 'value']);
    });
});
