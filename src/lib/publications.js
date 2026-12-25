export function formatPublicationPeriod(type) {
  switch (type) {
    case "this-week":
      return "questa settimana";

    case "next-week":
      return "la prossima settimana";

    case "two-weeks":
    case "next-2-weeks":
      return "le prossime 2 settimane";

    case "this-month":
      return "questo mese";

    default:
      return "il periodo selezionato";
  }
}

export function buildPublicationNotification(type) {
  const periodText = formatPublicationPeriod(type);
  return {
    title: "Orario pubblicato",
    body: `L’orario per ${periodText} è ora disponibile.`
  };
}
