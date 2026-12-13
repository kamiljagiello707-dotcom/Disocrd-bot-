// 🏴‍☠️ PiratShop︲wspólne reguły walidacji
const SNOWFLAKE = /^\d{17,20}$/; // ID z Discorda
const NICK_MC = /^[A-Za-z0-9_]{3,16}$/; // nick z Minecrafta (Java)
const calkowita = { validator: Number.isInteger, message: '{PATH} musi być liczbą całkowitą (grosze)' };

module.exports = { SNOWFLAKE, NICK_MC, calkowita };
