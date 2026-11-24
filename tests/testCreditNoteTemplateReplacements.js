const assert = require('assert');
const starkinfra = require('../index.js');
const {exampleCreditNote} = require('./utils/creditNote');
const {randomUUID} = require('crypto');
const {templateId, exampleProject} = require('./utils/user');

starkinfra.user = exampleProject;

const TemplateReplacements = starkinfra.creditNote.TemplateReplacements;

const templateReplacements = {
    guarantorName: 'Jon Snow',
    guarantorTaxId: '012.345.678-90',
    guarantorAddress: 'Avenida das Nacoes, 100'
};

describe('TestCreditNoteTemplateReplacementsParsing', function () {
    const apiJson = {...templateReplacements, keyOnlyTheApiKnows: 'x', anotherCamelCaseKey: 'y'};

    it('test_response_json_becomes_object_with_every_key', () => {
        const note = new starkinfra.CreditNote({...exampleCreditNote, templateReplacements: {...apiJson}});
        assert(note.templateReplacements instanceof TemplateReplacements);
        assert.deepStrictEqual({...note.templateReplacements}, apiJson);
    });

    it('test_object_is_kept', () => {
        const replacements = new TemplateReplacements({...templateReplacements});
        const note = new starkinfra.CreditNote({...exampleCreditNote, templateReplacements: replacements});
        assert.strictEqual(note.templateReplacements, replacements);
    });

    it('test_absent_and_null_stay_null', () => {
        assert.strictEqual(new starkinfra.CreditNote({...exampleCreditNote}).templateReplacements, null);
        const note = new starkinfra.CreditNote({...exampleCreditNote, templateReplacements: null});
        assert.strictEqual(note.templateReplacements, null);
    });

    it('test_other_types_are_rejected', () => {
        for (const invalid of ['text', 7, true, ['a']]) {
            assert.throws(
                () => new starkinfra.CreditNote({...exampleCreditNote, templateReplacements: invalid}),
                /templateReplacements/
            );
        }
    });
});

// Sandbox: SANDBOX_TEMPLATE_ID must be a template enabled for the Project under test, and the keys below must be
// placeholders of that template (any other key makes the API answer 500 and leaves a note that cannot be canceled).
describe('TestCreditNotePostWithTemplateReplacements', function(){
    this.timeout(30000);

    const placeholders = {
        nomeAvalista: 'Jon Snow',
        taxIdAvalista: '012.345.678-90',
        enderecoAvalista: 'Avenida das Nacoes, 100'
    };

    const buildNote = (replacements) => ({
        ...exampleCreditNote,
        externalId: randomUUID(),
        tags: ['sdk-test'],
        templateId: templateId || exampleCreditNote.templateId,
        signers: [{name: 'Jamie Lannister', contact: 'jamie.lannister@invaliddomain.com', method: 'link'}],
        payment: {accountNumber: '129340-1', bankCode: '00000000', branchCode: '1234', name: 'Jamie Lannister', taxId: '012.345.678-90'},
        templateReplacements: replacements
    });

    // Each note is canceled on its own, so one failure neither hides the assertion error nor leaves the other note open.
    const cancelAll = async (notes) => {
        for (const note of notes) {
            if (typeof note.id != 'string')
                continue;
            try {
                await starkinfra.creditNote.cancel(note.id);
            } catch (error) {
                console.error('could not cancel CreditNote ' + note.id);
            }
        }
    };

    it('test_success', async () => {
        const notes = await starkinfra.creditNote.create([buildNote(new TemplateReplacements(placeholders))]);
        try {
            for (const note of notes) {
                assert(typeof note.id == 'string');
                assert.deepStrictEqual({...note.templateReplacements}, placeholders);
            }
        } finally {
            await cancelAll(notes);
        }
    });

    it('test_object_and_raw_object_are_accepted_and_echo_the_same_keys', async () => {
        const notes = await starkinfra.creditNote.create([
            buildNote({...placeholders, valueNotSent: null}),
            buildNote(new TemplateReplacements({...placeholders, valueNotSent: null}))
        ]);
        try {
            assert.strictEqual(notes.length, 2);
            for (const note of notes) {
                assert.deepStrictEqual({...note.templateReplacements}, placeholders);
            }
        } finally {
            await cancelAll(notes);
        }
    });
});
