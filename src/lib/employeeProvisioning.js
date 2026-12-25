const PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*_-+=";

export function isValidEmailAddress(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// The employee never sees this password: the account is created with it and
// Firebase immediately emails a link to choose a real password. It only
// needs to be long, random, and satisfy Firebase password requirements.
export function generateTemporaryPassword() {
  const random = new Uint32Array(40);
  crypto.getRandomValues(random);
  const randomPart = Array.from(
    random,
    (value) => PASSWORD_ALPHABET[value % PASSWORD_ALPHABET.length]
  ).join("");
  return `Aa1!${randomPart}`;
}

export function provisioningErrorMessage(error) {
  switch (error?.code) {
    case "auth/email-already-in-use":
      return "Esiste già un account di accesso con questa email. Se il dipendente non riesce ad accedere, deve usare “Password dimenticata?” oppure un amministratore deve collegare l’account esistente.";
    case "auth/invalid-email":
      return "Inserisci un indirizzo email valido.";
    case "auth/operation-not-allowed":
      return "L’accesso con email e password non è attivo in Firebase Authentication.";
    case "auth/too-many-requests":
      return "Troppi tentativi. Aspetta qualche minuto e riprova.";
    case "auth/network-request-failed":
      return "Connessione non riuscita. Controlla la rete e riprova.";
    case "permission-denied":
    case "firestore/permission-denied":
      return "Permesso negato dal database. Verifica che il tuo profilo sia manager e che le regole Firestore siano pubblicate.";
    default:
      return "Impossibile creare l’accesso del dipendente. Riprova.";
  }
}
