// Błąd przeznaczony dla użytkownika – jego treść zostanie pokazana
// w wiadomości (w designie funkcji, która go zgłosiła).
//   throw new UserError('Nie masz uprawnień do tej akcji.');

class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

module.exports = { UserError };
