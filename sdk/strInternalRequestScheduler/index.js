const strInternalRequestScheduler = require('./strInternalRequestScheduler.js');

exports.log = require('./log');
exports.create = strInternalRequestScheduler.create;
exports.get = strInternalRequestScheduler.get;
exports.query = strInternalRequestScheduler.query;
exports.page = strInternalRequestScheduler.page;
exports.update = strInternalRequestScheduler.update;
exports.StrInternalRequestScheduler = strInternalRequestScheduler.StrInternalRequestScheduler;
