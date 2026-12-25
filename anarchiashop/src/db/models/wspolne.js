// ⚔️ AnarchiaShop︲wspólne walidatory pól
const SNOWFLAKE = /^\d{17,20}$/;
const calkowita = { validator: Number.isInteger, message: '{PATH} musi być liczbą całkowitą (grosze)' };
const id = (required = true) => ({ type: String, required, match: SNOWFLAKE });
const grosze = (min = 0) => ({ type: Number, default: 0, min, validate: calkowita });
module.exports = { SNOWFLAKE, calkowita, id, grosze };
