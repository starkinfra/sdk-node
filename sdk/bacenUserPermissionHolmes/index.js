const bacenUserPermissionHolmes = require('./bacenUserPermissionHolmes.js');

exports.log = require('./log');
exports.create = bacenUserPermissionHolmes.create;
exports.get = bacenUserPermissionHolmes.get;
exports.query = bacenUserPermissionHolmes.query;
exports.page = bacenUserPermissionHolmes.page;
exports.BacenUserPermissionHolmes = bacenUserPermissionHolmes.BacenUserPermissionHolmes;
