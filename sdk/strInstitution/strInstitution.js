const rest = require('../utils/rest.js');
const SubResource = require('starkcore').SubResource;


class StrInstitution extends SubResource {
    /**
     *
     * StrInstitution object
     *
     * @description The StrInstitution list holds every institution registered as an STR participant at the BCB.
     * The list is refreshed by an internal worker, so results are eventually consistent with the BCB.
     *
     * Attributes (return-only):
     * @param code [string]: bank code (COMPE) of the institution, without leading zeros. Empty when the institution has none. ex: '341'
     * @param ispb [string]: ISPB code of the institution. ex: '60701190'
     * @param name [string]: short name of the institution. ex: 'ITAU UNIBANCO S.A.'
     * @param fullName [string]: full name of the institution. ex: 'ITAU UNIBANCO S.A.'
     *
     */
    constructor({code = null, ispb = null, name = null, fullName = null}) {
        super();

        this.code = code;
        this.ispb = ispb;
        this.name = name;
        this.fullName = fullName;
    }
}

exports.StrInstitution = StrInstitution;
let resource = {'class': exports.StrInstitution, 'name': 'StrInstitution'};

exports.query = async function* ({limit, codes, ispbs, search, user} = {}) {
    /**
     *
     * Retrieve StrInstitutions
     *
     * @description Receive a generator of StrInstitution objects, the institutions registered as STR participants at the BCB.
     * This route is not paginated: one call returns the matching institutions up to limit. Without limit, the API's default applies,
     * so pass limit (up to 10000) to get the whole list.
     *
     * Parameters (optional):
     * @param limit [integer, default null]: maximum number of results in the single request. Max = 10000. ex: 5000
     * @param codes [list of strings, default null]: bank codes (COMPE) to filter by. ex: ['341', '237']
     * @param ispbs [list of strings, default null]: ISPB codes to filter by. ex: ['60701190']
     * @param search [string, default null]: terms that the name, full name, code or ISPB must all match. ex: 'itau'
     * @param user [Organization/Project object, default null]: Organization or Project object. Not necessary if starkinfra.user was set before function call.
     *
     * Return:
     * @returns generator of StrInstitution objects with updated attributes
     *
     */
    // getList would cap limit at 100 and, without a cursor, return no more than that
    let [institutions] = await rest.getPage(resource, {limit, codes, ispbs, search}, user);
    yield* institutions;
};
