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

export function provisioningErrorMessage(error, lang = "it") {
  const isEn = lang === "en";
  switch (error?.code) {
    case "auth/email-already-in-use":
      return isEn
        ? "A login account already exists for this email. If the employee cannot sign in, they should use “Forgot password?” or an administrator must link the existing account."
        : "Esiste già un account di accesso con questa email. Se il dipendente non riesce ad accedere, deve usare “Password dimenticata?” oppure un amministratore deve collegare l’account esistente.";
    case "auth/invalid-email":
      return isEn
        ? "Please enter a valid email address."
        : "Inserisci un indirizzo email valido.";
    case "auth/operation-not-allowed":
      return isEn
        ? "Email and password sign-in is not enabled in Firebase Authentication."
        : "L’accesso con email e password non è attivo in Firebase Authentication.";
    case "auth/too-many-requests":
      return isEn
        ? "Too many attempts. Please wait a few minutes and try again."
        : "Troppi tentativi. Aspetta qualche minuto e riprova.";
    case "auth/network-request-failed":
      return isEn
        ? "Network request failed. Check your connection and try again."
        : "Connessione non riuscita. Controlla la rete e riprova.";
    case "permission-denied":
    case "firestore/permission-denied":
      return isEn
        ? "Permission denied by the database. Verify your profile is a manager and Firestore rules are published."
        : "Permesso negato dal database. Verifica che il tuo profilo sia manager e che le regole Firestore siano pubblicate.";
    default:
      return isEn
        ? "Could not create employee access. Please try again."
        : "Impossibile creare l’accesso del dipendente. Riprova.";
  }
}
