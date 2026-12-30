// 🐒 JungleExchange︲wspólne walidatory pól
const SNOWFLAKE = /^\d{17,20}$/;
const calkowita = { validator: Number.isInteger, message: '{PATH} musi być liczbą całkowitą (grosze)' };
const id = (required = true) => ({ type: String, required, match: SNOWFLAKE });
const grosze = (min = 0) => ({ type: Number, default: 0, min, validate: calkowita });
// kwota, której jeszcze nie ma (null), np. zarobek przed rozliczeniem ticketa
const groszeAlboNic = () => ({ type: Number, default: null, min: 0, validate: { validator: (v) => v === null || Number.isInteger(v), message: calkowita.message } });
module.exports = { SNOWFLAKE, calkowita, id, grosze, groszeAlboNic };
