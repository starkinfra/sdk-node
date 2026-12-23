# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
and this project adheres to the following versioning pattern:

Given a version number MAJOR.MINOR.PATCH, increment:

- MAJOR version when the **API** version is incremented. This may include backwards incompatible changes;
- MINOR version when **breaking changes** are introduced OR **new functionalities** are added in a backwards compatible manner;
- PATCH version when backwards compatible bug **fixes** are implemented.


## [Unreleased]
### Added
- StrTedRequest and StrTedReversal resources, with their logs
- StrInternalRequest, StrExternalRequest, StrInstitutionRequest, StrInstitutionReversal and StrJudicialRequest resources, with their logs
- StrBacenPayment and StrBacenPaymentRequest resources, with their logs
- StrBalance and StrNotification resources, read only and without logs
- StrStatement resource, with csv and chunk downloads
- StrInternalRequestScheduler and BacenUserPermissionHolmes resources, with their logs
- StrInternalRequestScheduler update method
- StrInstitution resource, read only, with the whole list in a single request
- STR subscriptions to Event parsing
### Changed
- Event log of the 17 STR subscriptions is now the Log object of its resource instead of a plain object; its values read the same

## [0.24.0] - 2026-12-18
### Changed
- starkcore to v0.8.0 and starkbank-ecdsa to v2.0.0 (P-256 and P-384 support, hedged RFC 6979 nonces and low-S signatures; secp256k1 keys keep working as before)

## [0.23.0] - 2026-12-15
### Added
- PublicKey resource with query and page methods
### Changed
- starkcore to v0.7.0, which verifies signatures against every Stark public key the API lists (up to 10), not only the newest

## [0.22.0] - 2026-12-01
### Added
- templateReplacements parameter to CreditNote, as a free-keys creditNote.TemplateReplacements object (a plain object is still accepted)
- updateMulti function to IssuingCard, to update several cards in one request (PATCH /v2/issuing-card)
- holderName, holderTaxId and holderExternalId parameters to IssuingCard update, to assign a holder to a pending card
### Changed
- holderName, holderTaxId and holderExternalId are optional in IssuingCard, so a physical card can be created without a holder

## [0.21.0] - 2026-11-12
### Added
- disputeId attribute to PixRequest resource
- PixKeyHolmes.Log sub-resource
- PixKeyHolmes get function
- pixSubscriptionBacenId utility to generate Pix subscription bacenIds
- IssuingBillingInvoice resource
- IssuingBillingTransaction resource
- Statistics sub-resource parsing to PixUser
- limit and maxLimit attributes to IssuingBalance resource
- isPinDefined attribute to IssuingCard resource
- settlement, client and customerType attributes to IssuingProduct resource
- installmentCount, merchantCategoryNumber and confirmed attributes to IssuingPurchase resource
- schedule and purposes attributes to IssuingRule resource
- embosserName, created and updated attributes to IssuingStock resource
- walletDeviceScore, walletAccountScore and activationCode attributes to IssuingToken resource
- group attribute to MerchantCategory resource
- data, description, expired and jws attributes to BrcodePreview resource
- bacenId attribute to PixClaim resource
- fraudId attribute to PixInfraction resource
- description attribute to PixReversal resource
- chunkCount attribute to PixStatement resource
- type attribute to StaticBrcode resource
- tags attribute to IndividualAccountAttachment resource

### Fixed
- user default in IssuingStock query and page, which ignored the user set with starkinfra.user
- docstrings to reflect current business rules across Pix, Issuing and Credit resources
- Readme parse method call for IssuingTokenActivation
- user argument order in IssuingDesign.pdf and PixStatement.csv
- IssuingTokenDesign.pdf, which called a helper that does not exist
- user default in Webhook create, query and page and in IssuingInvoice create, which ignored the user set with starkinfra.user
- date component in bacenId.create, which used the weekday and a zero-indexed month instead of the day and month of the date, producing invalid ids
- bacenId, endToEndId, returnId and pixSubscriptionBacenId date generated in UTC instead of the machine timezone

### Removed
- IndividualDocument resource and its Log: no API route serves them

## [0.20.0] - 2026-07-29
### Added
- BusinessAccountRequest resource
- validatorLink attribute to IndividualAccountRequest resource
- complement attribute to IndividualAccountRequest address

## [0.19.0] - 2026-06-25
### Added
- PixPullSubscription resource
- PixPullRequest resource
- IssuingStockRule resource
- rules and debtorWorkspaceId parameters to CreditNote resource
- reason attribute to PixRequest resource
- PixFraud resource
- PixKeyHolmes resource
- PixInternalTransactionReport resource
- Business Identity resource
- Business Attachment resource
- Ledger resource
- LedgerLog resource
- LedgerTransaction resource

## [0.18.0] - 2026-06-22
### Changed
- AccountRequestAttachment resource renamed to IndividualAccountAttachment
- IndividualAccountRequest address field changed from string to object
- starkcore version to v0.3.0
- starkbank-ecdsa version to v1.2.0
### Added
- Deprecated create pix infraction
- IndividualAccountAttachment delete method
- birthDate attribute to IndividualAccountRequest and IndividualIdentity resources

## [0.17.0] - 2026-04-02
### Added
- Individual Account Request resource
- Account Request Attachment resource

## [0.16.0] - 2026-01-23
### Added
- new fields to PixChargeback and PixInfraction resources
- PixDispute resource and methods

## [0.15.0] - 2025-09-04
### Added
- CreditSigner resendToken method
### Fixed
- language attribute
- parse functions

## [0.14.0] - 2025-07-23
### Added
- CreditNote payment method

## [0.13.0] - 2025-06-27
### Added
- subcription and due attribute to BrcodePreview resource

## [0.12.0] - 2025-05-27
### Added
- CreditNote pdf method

## [0.11.0] - 2025-05-19
### Added
- get PixUser resource

## [0.10.0] - 2025-04-14
### Added
- priority parameter to PixRequest resource

## [0.9.0] - 2025-03-20
### Added
- operatorEmail and operatorPhone to PixInfraction resource

## [0.8.1] - 2024-07-10
### Fixed
- issuingWithdrawal create

## [0.8.0] - 2024-07-05
## Changed
- core version to v0.1.1
### Added
- request methods

## [0.7.2] - 2024-05-09
## Changed
- core version to v0.0.5

## [0.7.1] - 2024-04-01
### Fixed
- IssuingBalance return

## [0.7.0] - 2024-03-13
### Added
- update method to IssuingPurchase resource

## [0.6.2] - 2024-02-21
### Changed
- core version to v0.0.4

## [0.6.1] - 2024-01-12
### Fixed
- user export to rest resource
- Readme credentials examples

## [0.6.0] - 2024-01-08
### Changed
- internal structure to use starkcore as a dependency.
### Fixed
- sdk version

## [0.5.0] - 2023-12-12
### Added
- IssuingToken resource
- IssuingTokenLog resource
- IssuingTokenDesign resource
- IssuingTokenRequest sub-resource
- IssuingTokenActivation sub-resource
- merchantCategoryType, description, productId and holderId attributes to IssuingPurchase resource
### Changed
- senderTaxId and receiverTaxId parameters to DynamicBrcode resource

## [0.4.0] - 2023-05-18
### Added
- metadata attributes to IssuingPurchase resource

## [0.3.0] - 2023-05-11
### Added
- CreditHolmes resource
- IndividualIdentity resource
- IssuingRestock resource
- IssuingStock resource
- IssuingDesign resource
- IssuingEmbossingRequest resource
- IssuingEmbossingKit resource
- pin attribute to update method in IssuingCard resource
- payerId and endToEndId parameter to BrcodePreview resource
- cashier_bank_code and description parameter to StaticBrcode resource
### Changed
- change nominalAmount and amount parameter to conditionally required to CreditNote resource

## [0.2.0] - 2022-09-16
### Added
- StaticBrcode resource
- DynamicBrcode resource 
- CardMethod sub-resource
- MerchantCountry sub-resource
- MerchantCategory sub-resource
- CreditPreview sub-resource
- BrcodePreview resource
- code attribute to IssuingProduct resource
- expand parameter to create method in IssuingHolder resource
- default to fee, externalId and tags parameters to parse method in PixRequest and PixReversal resources
- tags parameter to PixClaim, PixInfraction, Pix Chargeback resources
- flow parameter to PixClaim resource
- flow parameter to query and page methods in PixClaim resource
- tags parameter to query and page methods in PixChargeback, PixClaim and PixInfraction resources
- zipCode, purpose, purchase, isPartialAllowed, cardTags and holderTags attributes to IssuingPurchase resource
- brcode, link and due attributes to IssuingInvoice resource
### Fixed
- JSON body returned from response method of PixRequest resource
- JSON body returned from response method of PixReversal resource
### Changed
- resource name from IssuingBin to IssuingProduct
- settlement parameter to fundingType in Issuing Product resource
- client parameter to holderType in Issuing Product resource
- CreditNotePreview sub-resource to creditPreview.CreditNotePreview sub-resource
- agent parameter to flow in PixInfraction and PixChargeback resources
- bankCode parameter to claimerBankCode in PixClaim resource
- agent parameter to flow on query and page methods in PixInfraction and PixChargeback resources
- creditnote.Signer sub-resource to CreditSigner resource
- PixDirector resource to sub-resource
### Removed 
- IssuingAuthorization resource
- bankCode attribute from PixReversal resource
- category parameter from IssuingProduct resource
- bacenId parameter from PixChargeback and PixInfraction resources
- agent parameter from PixClaim.Log resource

## [0.1.0] - 2022-06-03
### Added
- CreditNotePreview sub-resource
- credit receiver's billing address on CreditNote
### Removed
- updated attribute from IssuingBin resource
### Changed
- fine and interest attributes to return only on CreditNote.Invoice sub-resource

## [0.0.2] - 2022-05-23
### Added
- CreditNote resource for money lending with Stark Infra's endorsement
- IssuingAuthorization resource for Sub Issuers
- IssuingBalance resource for Sub Issuers
- IssuingBin resource for Sub Issuers
- IssuingCard resource for Sub Issuers
- IssuingHolder resource for Sub Issuers
- IssuingInvoice resource for Sub Issuers
- IssuingPurchase resource for Sub Issuers
- IssuingTransaction resource for Sub Issuers
- IssuingWithdrawal resource for Sub Issuers
- PixDirector resource for Direct Participants
- PixKey resource for Indirect and Direct Participants
- PixClaim resource for Indirect and Direct Participants
- PixChargeback resource for Indirect and Direct Participants
- PixInfraction resource for Indirect and Direct Participants
- PixDomain resource for Indirect and Direct Participants
- Event.get(), Event.query(), Event.page(), Event.delete() and Event.update() functions
- Event.Attempt sub-resource to allow retrieval of information on failed webhook event delivery attempts
- Webhook resource to receive Events

## [0.0.1] - 2022-03-18
### Added
- PixRequest resource for Indirect and Direct Participants
- PixReversal resource for Indirect and Direct Participants
- PixBalance resource for Indirect and Direct Participants
- PixStatement resource for Direct Participants
- Event resource for webhook receptions
