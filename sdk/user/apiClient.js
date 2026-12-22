const User = require('./user').User;


class ApiClient extends User {
    /**
     *
     * ApiClient object
     *
     * @description The ApiClient object is an authentication entity for the SDK that
     * can be used with or without a specific Workspace.
     * All requests to the Stark Infra API must be authenticated via an SDK user,
     * which must have been previously created at the Stark Infra website
     * [https://web.sandbox.starkinfra.com] or [https://web.starkinfra.com]
     * before you can use it in this SDK. ApiClients may be passed as the user parameter on
     * each request or may be defined as the default user at the start (See README).
     * If you are accessing a specific Workspace using ApiClient credentials, you should
     * specify the workspace ID when building the ApiClient object or by request, using
     * the starkinfra.apiClient.replace(apiClient, workspaceId) function, which creates a copy
     * of the apiClient object with the altered workspace ID.
     *
     * Parameters (required):
     * @param id [string]: unique id required to identify the apiClient. ex: '5656565656565656'
     * @param privateKey [string]: PEM string of the private key linked to the apiClient.
     * @param environment [string]: environment where the apiClient is being used. ex: 'sandbox' or 'production'
     *
     * Parameters (optional):
     * @param workspaceId [string, default null]: unique id of the accessed Workspace, if any. ex: null or '4848484848484848'
     * @param pem [string, default null]: private key in pem format. When informed, it is used instead of privateKey.
     *
     */
    constructor({
                    id, privateKey, environment, workspaceId=null, pem=null
                }) {
        super({id, privateKey, environment});
        this.workspaceId = workspaceId;
        if (pem)
            this.pem = pem;
    }

    accessId() {
        if (this.workspaceId)
            return 'api-client/' + this.id + '/workspace/' + this.workspaceId;
        return 'api-client/' + this.id;
    }
}

exports.ApiClient = ApiClient;

exports.replace = function (apiClient, workspaceId) {
    return new ApiClient({
        id: apiClient.id,
        environment: apiClient.environment,
        privateKey: apiClient.pem,
        workspaceId: workspaceId
    });
};
