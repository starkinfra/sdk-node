const strBacenPayment = require('./strBacenPayment.js');

exports.log = require('./log');
exports.create = strBacenPayment.create;
exports.query = strBacenPayment.query;
exports.get = strBacenPayment.get;
exports.page = strBacenPayment.page;
exports.StrBacenPayment = strBacenPayment.StrBacenPayment;
