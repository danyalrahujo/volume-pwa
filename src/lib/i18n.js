export const SUPPORTED_LANGUAGES = ["it", "en"];
export const DEFAULT_LANGUAGE = "it";
export const LANGUAGE_STORAGE_KEY = "volume.language.v1";

export function normalizeLanguage(value) {
  if (typeof value !== "string") {
    return DEFAULT_LANGUAGE;
  }
  const clean = value.trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(clean) ? clean : DEFAULT_LANGUAGE;
}

export function getLocale(lang) {
  return normalizeLanguage(lang) === "en" ? "en-GB" : "it-IT";
}

export const TRANSLATIONS = {
  it: {
    // Common
    "common.appSubtitle": "Orario",
    "common.cancel": "Annulla",
    "common.save": "Salva",
    "common.saving": "Salvataggio...",
    "common.delete": "Elimina",
    "common.edit": "Modifica",
    "common.close": "Chiudi",
    "common.closeMessage": "Chiudi messaggio",
    "common.today": "Oggi",
    "common.optional": "Opzionale",
    "common.loading": "Caricamento...",
    "common.connecting": "Connessione...",
    "common.signOut": "Esci",
    "common.admin": "ADMIN",
    "common.manager": "MANAGER",
    "common.accountant": "CONTABILE",
    "common.employee": "DIPENDENTE",
    "common.roleAdmin": "Amministratore",
    "common.roleManager": "Manager",
    "common.roleAccountant": "Contabile",
    "common.roleEmployee": "Dipendente",
    "common.you": "Tu",
    "common.employeeFallback": "Dipendente",
    "common.employeesCount": "{count} dipendenti",
    "common.shiftSingular": "turno",
    "common.shiftPlural": "turni",
    "common.daySingular": "giorno",
    "common.dayPlural": "giorni",
    "common.languageSelector": "Seleziona lingua",

    // Login & Auth
    "login.email": "Email",
    "login.emailPlaceholder": "nome@esempio.it",
    "login.password": "Password",
    "login.passwordPlaceholder": "La tua password",
    "login.showPassword": "Mostra password",
    "login.hidePassword": "Nascondi password",
    "login.show": "Mostra",
    "login.hide": "Nascondi",
    "login.submit": "Accedi",
    "login.submitting": "Accesso in corso...",
    "login.forgotPassword": "Password dimenticata?",
    "login.sendingReset": "Invio in corso...",
    "login.privateText": "Orario privato dei dipendenti",
    "login.errorInvalidCredential": "Email o password non corretti.",
    "login.errorInvalidEmail": "Inserisci un indirizzo email valido.",
    "login.errorGeneric": "Accesso non riuscito. Riprova.",
    "login.resetMissingEmail":
      "Inserisci la tua email, poi tocca \"Password dimenticata?\".",
    "login.resetSent":
      "Se esiste un account con questa email, riceverai un link per reimpostare la password.",
    "auth.profileNotFound": "Il tuo profilo VOLUME non è stato trovato.",
    "auth.profileLoadError": "Impossibile caricare il tuo profilo VOLUME.",
    "auth.profileInactive":
      "Il tuo profilo VOLUME non è attivo. Contatta il manager per verificare l’accesso.",

    // Navigation & Push
    "nav.timetable": "📅 Turni",
    "nav.employees": "👥 Dipendenti",
    "nav.hours": "⏱ Ore",
    "nav.requests": "🔄 Richieste",
    "nav.notifications": "🔔 Notifiche",
    "nav.presets": "⚙️ Turni predefiniti",
    "nav.payroll": "💶 Stipendi",
    "nav.earnings": "💶 Guadagni",
    "nav.permissions": "🛡️ Permessi",
    "nav.labelTimetable": "Turni",
    "nav.labelEmployees": "Dipendenti",
    "nav.labelHours": "Ore",
    "nav.labelRequests": "Richieste",
    "nav.labelNotifications": "Notifiche",
    "nav.labelPresets": "Predefiniti",
    "nav.labelPayroll": "Stipendi",
    "nav.labelEarnings": "Guadagni",
    "nav.labelPermissions": "Permessi",
    "nav.mainAria": "Navigazione principale",
    "push.enable": "🔔 Attiva notifiche",
    "push.active": "🔔 Notifiche attive",
    "push.enableLabel": "Attiva notifiche",
    "push.activeLabel": "Notifiche attive",
    "push.unsupportedDevice":
      "Le notifiche non sono supportate su questo dispositivo.",
    "push.unsupportedBrowser":
      "Le notifiche non sono supportate su questo browser.",
    "push.permissionDenied": "Permesso per le notifiche non concesso.",
    "push.tokenFailed":
      "Impossibile attivare le notifiche su questo dispositivo.",
    "push.setupFailed": "Impossibile attivare le notifiche. Riprova.",

    // Timetable
    "timetable.title": "Orario",
    "timetable.subtitleManager": "Gestisci i turni per dipartimento",
    "timetable.subtitleEmployee": "Consulta i turni della settimana",
    "timetable.departmentHeader": "DIPARTIMENTO",
    "timetable.weeklyView": "Vista settimanale",
    "timetable.publish": "📢 Pubblica turni",
    "timetable.shareWhatsApp": "🟢 Condividi su WhatsApp",
    "timetable.addShift": "+ Aggiungi turno",
    "timetable.shareTitle": "Condividi orario",
    "timetable.shareSubtitle":
      "Genera un'immagine o un PDF da inviare su WhatsApp.",
    "timetable.periodLabel": "Periodo dell'orario",
    "timetable.periodThisWeek": "Questa settimana",
    "timetable.periodNextWeek": "Prossima settimana",
    "timetable.periodTwoWeeks": "Prossime 2 settimane",
    "timetable.periodThisMonth": "Questo mese",
    "timetable.fileFormat": "Formato del file",
    "timetable.formatPng": "Immagine PNG",
    "timetable.formatPdf": "Documento PDF",
    "timetable.generating": "Generazione in corso...",
    "timetable.generateAndShare": "Genera e condividi",
    "timetable.publishTitle": "Pubblica orario",
    "timetable.publishSubtitle":
      "Scegli il periodo che desideri pubblicare.",
    "timetable.publishConfirm": "Pubblica",
    "timetable.publishing": "Pubblicazione...",
    "timetable.publishedAlert": "Orario pubblicato",
    "timetable.publishError": "Errore di pubblicazione: {message}",
    "timetable.publishedNotifTitle": "Orario pubblicato",
    "timetable.publishedNotifBody":
      "Il calendario per {period} è ora disponibile.",
    "timetable.exportHeading": "ORARIO DEL PERSONALE",
    "timetable.exportWeekOf": "{month} · Settimana {current} di {total}",
    "timetable.exportImageError": "Impossibile creare l'immagine.",
    "timetable.exportMultiPngAlert":
      "Sono state generate {count} immagini PNG, una per settimana. Controlla la cartella Download.",
    "timetable.exportError": "Impossibile generare il file: {message}",
    "timetable.whatsappTitle": "VOLUME – Orario del personale",
    "timetable.whatsappMessage":
      "📅 VOLUME – Orario del personale\n{period}\nOrario aggiornato.",

    // Next shift card
    "nextShift.title": "Il tuo prossimo turno",
    "nextShift.inProgress": "In corso",
    "nextShift.none": "Nessun turno in programma",
    "nextShift.endsNextDay": "termina il giorno dopo",
    "nextShift.shiftsThisMonth": "Turni questo mese",
    "nextShift.hoursThisMonth": "Ore questo mese",

    // Shift Editor
    "shiftEditor.editTitle": "Modifica turno",
    "shiftEditor.addTitle": "Aggiungi turno",
    "shiftEditor.editSubtitle": "Aggiorna l'orario ufficiale",
    "shiftEditor.addSubtitle": "Crea un nuovo turno ufficiale",
    "shiftEditor.employee": "DIPENDENTE",
    "shiftEditor.selectEmployee": "— Seleziona dipendente —",
    "shiftEditor.preset": "TURNO PREDEFINITO",
    "shiftEditor.selectPreset": "— Seleziona turno —",
    "shiftEditor.date": "DATA",
    "shiftEditor.addDate": "＋ Aggiungi data",
    "shiftEditor.selectedDates": "DATE SELEZIONATE",
    "shiftEditor.departments": "DIPARTIMENTI",
    "shiftEditor.start": "Inizio",
    "shiftEditor.end": "Fine",
    "shiftEditor.duration": "Durata",
    "shiftEditor.tooLong": "— troppo lunga (massimo 16 ore)",
    "shiftEditor.deleteShift": "Elimina turno",
    "shiftEditor.deleteConfirm": "Eliminare questo turno?",
    "shiftEditor.errorManagerOnly": "Solo un manager può modificare i turni.",
    "shiftEditor.errorInvalid":
      "Controlla dipendente, orario e dipartimento del turno.",
    "shiftEditor.errorNoDate": "Seleziona almeno una data valida.",
    "shiftEditor.errorTooLong":
      "La durata del turno supera le 16 ore. Controlla orario di inizio e fine.",
    "shiftEditor.errorOverlap":
      "Questo dipendente ha già un turno che si sovrappone all'orario selezionato.",
    "shiftEditor.errorSave": "Impossibile salvare il turno.",
    "shiftEditor.errorDelete": "Impossibile eliminare il turno.",
    "shiftEditor.errorLoad": "Impossibile caricare i turni.",

    // Employees
    "employees.title": "Dipendenti",
    "employees.add": "+ Aggiungi dipendente",
    "employees.empty": "Nessun dipendente ancora.",
    "employees.deleteTitle": "Elimina dipendente",
    "employees.modalTitle": "Aggiungi dipendente",
    "employees.modalSubtitle":
      "L’accesso verrà creato automaticamente e il dipendente riceverà un’email per scegliere la password.",
    "employees.nameLabel": "Nome del dipendente",
    "employees.namePlaceholder": "Es. Marco",
    "employees.emailLabel": "Email del dipendente",
    "employees.emailPlaceholder": "Es. marco@esempio.it",
    "employees.roleLabel": "Ruolo",
    "employees.roleHelpAdmin":
      "Accesso completo a tutte le funzioni, stipendi, calendario, dipendenti e gestione permessi.",
    "employees.roleHelpManager":
      "Accesso configurabile dall’amministratore. Seleziona i privilegi iniziali qui sotto o modificali in qualsiasi momento dalla scheda Permessi.",
    "employees.roleHelpAccountant":
      "Privilegi preassegnati: visualizzazione ore lavorate, gestione completa stipendi, tariffe, pagamenti, ricevute PDF e invio email.",
    "employees.roleHelpEmployee":
      "Accesso standard dipendente: visualizza l’orario, i propri guadagni personali e invia richieste di turno.",
    "employees.roleLockedEmployee":
      "I manager possono creare solo account Dipendente. Solo un Amministratore può assegnare ruoli elevati.",
    "employees.managerPrivilegesLabel": "Privilegi iniziali del manager",
    "employees.includeInTimetable":
      "Includi anche nell’orario turni e negli stipendi",
    "employees.payTypeLabel": "Modalità di retribuzione",
    "employees.payTypeShift": "A turno (predefinito: mezzo / intero)",
    "employees.payTypeHourly": "Tariffa oraria (€/ora)",
    "employees.hourlyRateLabel": "Paga oraria (€ / ora)",
    "employees.hourlyRatePlaceholder": "Es. 10.00",
    "employees.errorCannotDeleteElevated":
      "Solo un amministratore può rimuovere questo profilo.",
    "employees.creating": "Creazione accesso...",
    "employees.createSubmit": "Aggiungi e crea accesso",
    "employees.errorManagerOnly": "Solo un manager può aggiungere dipendenti.",
    "employees.errorAlreadyExists":
      "Esiste già un dipendente con accesso per questa email.",
    "employees.errorLoad": "Impossibile caricare i dipendenti.",
    "employees.errorDelete": "Impossibile eliminare il dipendente.",
    "employees.errorRollback":
      "Account creato ma profilo non completato. Contatta l’amministratore Firebase prima di riprovare con questa email.",
    "employees.noticeCreatedEmailSent":
      "Accesso creato per {name}. Abbiamo inviato a {email} un’email con il link per scegliere la password.",
    "employees.noticeCreatedNoEmail":
      "Accesso creato per {name}, ma l’email non è stata inviata. Il dipendente può usare “Password dimenticata?” nella schermata di accesso.",
    "employees.deleteConfirmBase":
      "Eliminare {name}? Verrà rimosso anche il suo accesso all’app.",
    "employees.deleteConfirmShifts":
      "\n\nQuesto dipendente ha {count} {unit}. Anche i turni verranno eliminati.",

    // Hours
    "hours.title": "Ore",
    "hours.subtitle": "Ore e giorni lavorati",
    "hours.days": "giorni",
    "hours.totalHours": "ore totali",

    // Employee Private Earnings
    "earnings.title": "I miei guadagni",
    "earnings.subtitle": "Riepilogo personale di ore lavorate, turni e compensi",
    "earnings.unlinkedTitle": "Profilo orario non ancora collegato",
    "earnings.unlinkedBody":
      "Il tuo account non è ancora associato a un profilo dipendente nell’orario. Contatta il manager per collegare la tua email.",
    "earnings.modeMonthly": "Mensile",
    "earnings.modeCustom": "Periodo personalizzato",
    "earnings.prevMonth": "Mese precedente",
    "earnings.nextMonth": "Mese successivo",
    "earnings.lastWeek": "Settimana scorsa",
    "earnings.last14Days": "Ultimi 14 giorni",
    "earnings.lastMonth": "Mese scorso",
    "earnings.from": "Dal",
    "earnings.to": "Al",
    "earnings.invalidRange":
      "Seleziona un intervallo di date valido (la data iniziale deve essere precedente o uguale alla data finale).",
    "earnings.totalForPeriod": "Guadagno totale · {period}",
    "earnings.workedHours": "Ore lavorate",
    "earnings.shiftSplit": "{half} mezzi · {full} interi",
    "earnings.breakdownTitle": "Dettaglio turni svolti",
    "earnings.noShifts": "Nessun turno registrato nel periodo selezionato.",
    "earnings.colDate": "Data",
    "earnings.colTime": "Orario",
    "earnings.colDepartment": "Reparto",
    "earnings.colDuration": "Durata",
    "earnings.colType": "Tipo",
    "earnings.colAmount": "Compenso",
    "earnings.tierHalf": "Mezzo turno",
    "earnings.tierFull": "Turno intero",
    "earnings.tierHourly": "Oraria",
    "earnings.schemeHourly": "Tariffa oraria ({rate}/ora)",
    "earnings.schemeShift": "A turno (≤ {hours}h: {half} / > {hours}h: {full})",
    "earnings.footerTotal": "Totale ({hours})",

    // Requests
    "requests.titleManager": "Richieste",
    "requests.titleEmployee": "Le mie richieste",
    "requests.subtitleManager": "Esamina le richieste dei dipendenti",
    "requests.subtitleEmployee": "Richiedi ferie o modifiche",
    "requests.newButton": "+ Nuova richiesta",
    "requests.emptyTitle": "Nessuna richiesta",
    "requests.emptyManager": "Non ci sono ancora richieste dei dipendenti.",
    "requests.emptyEmployee": "Non hai ancora inviato nessuna richiesta.",
    "requests.typeDayOff": "Giorno libero",
    "requests.typeShiftChange": "Cambio turno",
    "requests.typeShiftSwap": "Scambio turno",
    "requests.statusPending": "In attesa",
    "requests.statusApproved": "Approvato",
    "requests.statusRejected": "Rifiutato",
    "requests.statusExpired": "Scaduta",
    "requests.expiredNotice":
      "Il turno o l’orario richiesto è già iniziato o passato: questa richiesta non può più essere approvata.",
    "requests.requestedDate": "Data richiesta",
    "requests.employeeShift": "Turno di {name}",
    "requests.yourShift": "Il tuo turno",
    "requests.swapWith": "Scambia con",
    "requests.theirShift": "Turno del collega",
    "requests.originalShift": "Turno originale",
    "requests.currentShift": "Turno attuale",
    "requests.requestedShift": "Turno richiesto",
    "requests.reason": "Motivo",
    "requests.managerComment": "Commento del manager",
    "requests.reject": "Rifiuta",
    "requests.approve": "Approva",
    "requests.approveTitle": "Approva richiesta",
    "requests.rejectTitle": "Rifiuta richiesta",
    "requests.commentPlaceholder": "Aggiungi un commento...",
    "requests.approvedNotice": "Richiesta approvata e orario aggiornato.",
    "requests.rejectedNotice": "Richiesta rifiutata.",
    "requests.errorLoad": "Impossibile caricare le richieste.",
    "requests.errorLoadOwn": "Impossibile caricare le tue richieste.",
    "requests.errorDuplicate":
      "Hai già una richiesta in attesa per questo turno.",
    "requests.errorCreate": "Impossibile inviare la richiesta.",
    "requests.errorApprove": "Impossibile approvare la richiesta.",
    "requests.errorReject": "Impossibile rifiutare la richiesta.",
    "requests.errorEmployeeNotFound":
      "Impossibile trovare questo dipendente nell’orario. Collega prima la sua email di accesso.",
    "requests.errorShiftNotFound":
      "Il turno originale non esiste più nell’orario.",
    "requests.errorShiftStartedOrPast":
      "Non è possibile approvare o richiedere modifiche su un turno già iniziato o passato.",
    "requests.errorProposedTimePast":
      "Il nuovo orario di inizio richiesto è già passato.",
    "requests.errorNoChange":
      "Seleziona un orario diverso da quello attuale del turno.",
    "requests.errorOwnershipChanged":
      "Il turno è stato riassegnato nel frattempo e non appartiene più allo stesso dipendente.",
    "requests.errorSwapSameEmployee":
      "Seleziona un turno appartenente a un altro dipendente.",
    "requests.errorChangeMissing":
      "Alla richiesta di cambio turno manca il turno o il nuovo orario.",
    "requests.errorChangeTooLong":
      "La durata richiesta supera le 16 ore. Controlla inizio e fine.",
    "requests.errorChangeOverlap":
      "Il nuovo orario si sovrappone a un altro turno di questo dipendente.",
    "requests.errorSwapMissing":
      "Alla richiesta di scambio manca uno dei turni.",
    "requests.errorSwapNotFound":
      "Uno dei turni in questo scambio non può essere trovato.",
    "requests.errorSwapOverlap":
      "Questo scambio creerebbe turni sovrapposti per uno dei dipendenti.",
    "requests.errorUnsupportedType": "Tipo di richiesta non supportato: {type}",

    // New Request Modal
    "newRequest.title": "Nuova richiesta",
    "newRequest.subtitle": "Seleziona uno dei tuoi turni programmati",
    "newRequest.noShiftsTitle": "Nessun turno programmato",
    "newRequest.noShiftsBody":
      "Al momento non hai turni futuri per cui inviare una richiesta.",
    "newRequest.selectShift": "Seleziona il tuo turno",
    "newRequest.chooseShift": "Scegli un turno...",
    "newRequest.selectedShift": "Turno selezionato",
    "newRequest.dayOffDesc": "Richiedi un giorno libero per questo turno",
    "newRequest.shiftChangeDesc": "Richiedi un orario di lavoro diverso",
    "newRequest.shiftSwapDesc":
      "Scambia questo turno con un altro dipendente",
    "newRequest.newStart": "Nuovo orario di inizio",
    "newRequest.newEnd": "Nuovo orario di fine",
    "newRequest.chooseEmployee": "Scegli un dipendente...",
    "newRequest.chooseTheirShift": "Scegli il suo turno...",
    "newRequest.reasonPlaceholderChange":
      "Perché hai bisogno di un orario diverso?",
    "newRequest.reasonPlaceholderDayOff":
      "Perché hai bisogno di questo giorno libero?",
    "newRequest.important": "Importante",
    "newRequest.warning":
      "L’invio di una richiesta non modifica l’orario ufficiale: è necessaria l’approvazione del manager.",
    "newRequest.noSwapShifts":
      "Questo dipendente non ha turni futuri disponibili per lo scambio.",
    "newRequest.reasonPlaceholderSwap":
      "Aggiungi eventuali dettagli sullo scambio...",
    "newRequest.errorProposedTimePast":
      "Il nuovo orario di inizio è già passato per oggi.",
    "newRequest.errorNoChange":
      "Scegli un orario diverso da quello attuale del turno.",
    "newRequest.submitting": "Invio in corso...",
    "newRequest.submit": "Invia richiesta",

    // Shift Presets
    "presets.title": "Turni predefiniti",
    "presets.subtitle": "Gestisci gli orari predefiniti per ogni reparto.",
    "presets.add": "+ Aggiungi turno",
    "presets.configuredTitle": "Orari configurati",
    "presets.configuredSubtitle":
      "Seleziona gli orari che vuoi usare quando crei un nuovo turno.",
    "presets.emptyTitle": "Nessun turno predefinito",
    "presets.emptyBody":
      "Crea il primo turno predefinito per velocizzare la gestione del calendario.",
    "presets.createFirst": "+ Crea il primo turno",
    "presets.departmentPrefix": "Reparto:",
    "presets.durationPrefix": "Durata:",
    "presets.editTitle": "Modifica turno predefinito",
    "presets.newTitle": "Nuovo turno predefinito",
    "presets.nameLabel": "Nome turno",
    "presets.namePlaceholder": "Es. Bar 1",
    "presets.departmentLabel": "Reparto",
    "presets.nameRequired": "Inserisci il nome del turno.",
    "presets.tooLongAlert":
      "La durata supera le 16 ore. Controlla inizio e fine.",
    "presets.deleteConfirm": "Eliminare questo turno predefinito?",
    "presets.errorLoad": "Impossibile caricare i turni predefiniti.",
    "presets.errorCreate": "Impossibile creare il turno predefinito.",
    "presets.errorUpdate": "Impossibile aggiornare il turno predefinito.",
    "presets.errorDelete": "Impossibile eliminare il turno predefinito.",

    // Notifications
    "notifications.title": "Notifiche",
    "notifications.subtitle": "Aggiornamenti da VOLUME",
    "notifications.emptyTitle": "Nessuna notifica",
    "notifications.emptyBody": "Sei al passo con gli aggiornamenti.",
    "notifications.badgeTimetable": "Orario",

    // Payroll RBAC
    "payroll.subtitleFull":
      "Calcolo automatico da turni e ore · Gestione tariffe, pagamenti e ricevute PDF",
    "payroll.subtitleReadOnly":
      "Calcolo automatico da turni e ore · Accesso in sola lettura",
    "payroll.readOnlyBanner":
      "Modalità sola lettura: puoi consultare importi e dettagli dei turni. Solo un Amministratore, un Contabile o un Manager con permesso «Gestisci stipendi e pagamenti» può modificare le tariffe o confermare pagamenti.",
    "payroll.errorNoHandlePermission":
      "Non hai il permesso per modificare le tariffe o inviare ricevute stipendio.",

    // Admin Permissions View
    "permissions.title": "Ruoli e Permessi",
    "permissions.subtitle":
      "Gestisci i ruoli degli utenti e assegna privilegi specifici ai manager",
    "permissions.addUser": "+ Aggiungi utente",
    "permissions.kpiAdmins": "Amministratori",
    "permissions.kpiManagers": "Manager",
    "permissions.kpiAccountants": "Contabili",
    "permissions.kpiEmployees": "Dipendenti",
    "permissions.managersSectionTitle": "Privilegi dei Manager",
    "permissions.managersSectionSubtitle":
      "Attiva o disattiva in tempo reale cosa può vedere e modificare ciascun manager.",
    "permissions.noManagersTitle": "Nessun manager configurato",
    "permissions.noManagersBody":
      "Aggiungi un nuovo utente con ruolo Manager oppure cambia il ruolo di un utente nell’elenco qui sotto per assegnargli privilegi personalizzati.",
    "permissions.allUsersTitle": "Tutti gli account e ruoli",
    "permissions.allUsersSubtitle":
      "Assegna o modifica il ruolo di ogni utente. Gli amministratori hanno sempre accesso completo; i contabili gestiscono automaticamente stipendi e pagamenti.",
    "permissions.filterAll": "Tutti",
    "permissions.roleSelectLabel": "Ruolo",
    "permissions.selfAdminLocked":
      "Non puoi rimuovere il tuo stesso ruolo di amministratore.",
    "permissions.permManageCalendar": "Aggiungi e aggiorna calendario",
    "permissions.permManageCalendarDesc":
      "Crea, modifica ed elimina turni, pubblica l’orario, condividi su WhatsApp e gestisci i turni predefiniti.",
    "permissions.permManageRequests": "Gestisci richieste turni",
    "permissions.permManageRequestsDesc":
      "Visualizza tutte le richieste dei dipendenti e approva o rifiuta ferie, cambi e scambi turno.",
    "permissions.permManageEmployees": "Gestisci dipendenti e ore",
    "permissions.permManageEmployeesDesc":
      "Visualizza il riepilogo ore lavorate e aggiungi o rimuovi account dipendente.",
    "permissions.permViewPayroll": "Visualizza stipendi",
    "permissions.permViewPayrollDesc":
      "Consulta i calcoli degli stipendi, i totali e i dettagli turni in sola lettura.",
    "permissions.permHandlePayroll": "Gestisci stipendi e pagamenti",
    "permissions.permHandlePayrollDesc":
      "Modifica tariffe predefinite e individuali, segna pagamenti, scarica ricevute PDF e invia email automatiche.",
    "permissions.summaryFullAccess": "Accesso completo a tutte le sezioni",
    "permissions.summaryAccountant":
      "Preassegnato: Ore · Visualizza stipendi · Gestisci stipendi e pagamenti",
    "permissions.summaryEmployee":
      "Orario personale · I miei guadagni · Le mie richieste",
    "permissions.summaryNoPrivileges":
      "Nessun privilegio manager attivo (sola lettura)",
    "permissions.activeCount": "{count} attivi",
    "permissions.updatedNotice": "Permessi aggiornati per {name}.",
    "permissions.roleUpdatedNotice": "Ruolo di {name} aggiornato a {role}.",
    "permissions.errorUpdate":
      "Impossibile aggiornare ruoli o permessi. Verifica che firestore.rules sia pubblicato.",
    "permissions.emptyUsers": "Nessun utente trovato per questo filtro.",

    // Error Boundary
    "errorBoundary.title": "Qualcosa è andato storto",
    "errorBoundary.body":
      "Questa sezione non si è caricata correttamente. I tuoi dati non sono stati modificati.",
    "errorBoundary.reload": "Ricarica la pagina"
  },

  en: {
    // Common
    "common.appSubtitle": "Schedule",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.saving": "Saving...",
    "common.delete": "Delete",
    "common.edit": "Edit",
    "common.close": "Close",
    "common.closeMessage": "Dismiss message",
    "common.today": "Today",
    "common.optional": "Optional",
    "common.loading": "Loading...",
    "common.connecting": "Connecting...",
    "common.signOut": "Sign out",
    "common.admin": "ADMIN",
    "common.manager": "MANAGER",
    "common.accountant": "ACCOUNTANT",
    "common.employee": "EMPLOYEE",
    "common.roleAdmin": "Admin",
    "common.roleManager": "Manager",
    "common.roleAccountant": "Accountant",
    "common.roleEmployee": "Employee",
    "common.you": "You",
    "common.employeeFallback": "Employee",
    "common.employeesCount": "{count} employees",
    "common.shiftSingular": "shift",
    "common.shiftPlural": "shifts",
    "common.daySingular": "day",
    "common.dayPlural": "days",
    "common.languageSelector": "Select language",

    // Login & Auth
    "login.email": "Email",
    "login.emailPlaceholder": "name@example.com",
    "login.password": "Password",
    "login.passwordPlaceholder": "Your password",
    "login.showPassword": "Show password",
    "login.hidePassword": "Hide password",
    "login.show": "Show",
    "login.hide": "Hide",
    "login.submit": "Sign in",
    "login.submitting": "Signing in...",
    "login.forgotPassword": "Forgot password?",
    "login.sendingReset": "Sending...",
    "login.privateText": "Private employee schedule",
    "login.errorInvalidCredential": "Incorrect email or password.",
    "login.errorInvalidEmail": "Please enter a valid email address.",
    "login.errorGeneric": "Sign in failed. Please try again.",
    "login.resetMissingEmail":
      "Enter your email first, then tap \"Forgot password?\".",
    "login.resetSent":
      "If an account exists with this email, you will receive a password reset link.",
    "auth.profileNotFound": "Your VOLUME profile was not found.",
    "auth.profileLoadError": "Could not load your VOLUME profile.",
    "auth.profileInactive":
      "Your VOLUME profile is not active. Contact the manager to check your access.",

    // Navigation & Push
    "nav.timetable": "📅 Timetable",
    "nav.employees": "👥 Employees",
    "nav.hours": "⏱ Hours",
    "nav.requests": "🔄 Requests",
    "nav.notifications": "🔔 Notifications",
    "nav.presets": "⚙️ Shift presets",
    "nav.payroll": "💶 Payroll",
    "nav.earnings": "💶 Earnings",
    "nav.permissions": "🛡️ Permissions",
    "nav.labelTimetable": "Timetable",
    "nav.labelEmployees": "Employees",
    "nav.labelHours": "Hours",
    "nav.labelRequests": "Requests",
    "nav.labelNotifications": "Alerts",
    "nav.labelPresets": "Presets",
    "nav.labelPayroll": "Payroll",
    "nav.labelEarnings": "Earnings",
    "nav.labelPermissions": "Access",
    "nav.mainAria": "Main navigation",
    "push.enable": "🔔 Enable notifications",
    "push.active": "🔔 Notifications active",
    "push.enableLabel": "Enable notifications",
    "push.activeLabel": "Notifications active",
    "push.unsupportedDevice":
      "Notifications are not supported on this device.",
    "push.unsupportedBrowser":
      "Notifications are not supported in this browser.",
    "push.permissionDenied": "Notification permission was not granted.",
    "push.tokenFailed": "Could not enable notifications on this device.",
    "push.setupFailed": "Could not enable notifications. Please try again.",

    // Timetable
    "timetable.title": "Timetable",
    "timetable.subtitleManager": "Manage shifts by department",
    "timetable.subtitleEmployee": "View weekly shifts",
    "timetable.departmentHeader": "DEPARTMENT",
    "timetable.weeklyView": "Weekly view",
    "timetable.publish": "📢 Publish shifts",
    "timetable.shareWhatsApp": "🟢 Share on WhatsApp",
    "timetable.addShift": "+ Add shift",
    "timetable.shareTitle": "Share timetable",
    "timetable.shareSubtitle":
      "Generate an image or PDF to share on WhatsApp.",
    "timetable.periodLabel": "Timetable period",
    "timetable.periodThisWeek": "This week",
    "timetable.periodNextWeek": "Next week",
    "timetable.periodTwoWeeks": "Next 2 weeks",
    "timetable.periodThisMonth": "This month",
    "timetable.fileFormat": "File format",
    "timetable.formatPng": "PNG image",
    "timetable.formatPdf": "PDF document",
    "timetable.generating": "Generating...",
    "timetable.generateAndShare": "Generate & share",
    "timetable.publishTitle": "Publish timetable",
    "timetable.publishSubtitle":
      "Choose the period you want to publish.",
    "timetable.publishConfirm": "Publish",
    "timetable.publishing": "Publishing...",
    "timetable.publishedAlert": "Timetable published",
    "timetable.publishError": "Publish error: {message}",
    "timetable.publishedNotifTitle": "Timetable published",
    "timetable.publishedNotifBody":
      "The timetable for {period} is now available.",
    "timetable.exportHeading": "STAFF TIMETABLE",
    "timetable.exportWeekOf": "{month} · Week {current} of {total}",
    "timetable.exportImageError": "Could not create the image.",
    "timetable.exportMultiPngAlert":
      "Generated {count} PNG images, one per week. Check your Downloads folder.",
    "timetable.exportError": "Could not generate file: {message}",
    "timetable.whatsappTitle": "VOLUME – Staff timetable",
    "timetable.whatsappMessage":
      "📅 VOLUME – Staff timetable\n{period}\nUpdated schedule.",

    // Next shift card
    "nextShift.title": "Your next shift",
    "nextShift.inProgress": "In progress",
    "nextShift.none": "No upcoming shifts",
    "nextShift.endsNextDay": "ends next day",
    "nextShift.shiftsThisMonth": "Shifts this month",
    "nextShift.hoursThisMonth": "Hours this month",

    // Shift Editor
    "shiftEditor.editTitle": "Edit shift",
    "shiftEditor.addTitle": "Add shift",
    "shiftEditor.editSubtitle": "Update the official timetable",
    "shiftEditor.addSubtitle": "Create a new official shift",
    "shiftEditor.employee": "EMPLOYEE",
    "shiftEditor.selectEmployee": "— Select employee —",
    "shiftEditor.preset": "SHIFT PRESET",
    "shiftEditor.selectPreset": "— Select preset —",
    "shiftEditor.date": "DATE",
    "shiftEditor.addDate": "＋ Add date",
    "shiftEditor.selectedDates": "SELECTED DATES",
    "shiftEditor.departments": "DEPARTMENTS",
    "shiftEditor.start": "Start",
    "shiftEditor.end": "End",
    "shiftEditor.duration": "Duration",
    "shiftEditor.tooLong": "— too long (max 16 hours)",
    "shiftEditor.deleteShift": "Delete shift",
    "shiftEditor.deleteConfirm": "Delete this shift?",
    "shiftEditor.errorManagerOnly": "Only a manager can modify shifts.",
    "shiftEditor.errorInvalid":
      "Check the employee, shift times, and department.",
    "shiftEditor.errorNoDate": "Select at least one valid date.",
    "shiftEditor.errorTooLong":
      "Shift duration exceeds 16 hours. Check start and end times.",
    "shiftEditor.errorOverlap":
      "This employee already has a shift overlapping the selected time.",
    "shiftEditor.errorSave": "Could not save shift.",
    "shiftEditor.errorDelete": "Could not delete shift.",
    "shiftEditor.errorLoad": "Could not load shifts.",

    // Employees
    "employees.title": "Employees",
    "employees.add": "+ Add employee",
    "employees.empty": "No employees yet.",
    "employees.deleteTitle": "Delete employee",
    "employees.modalTitle": "Add employee",
    "employees.modalSubtitle":
      "Access will be created automatically and the employee will receive an email to choose their password.",
    "employees.nameLabel": "Employee name",
    "employees.namePlaceholder": "e.g. Mike",
    "employees.emailLabel": "Employee email",
    "employees.emailPlaceholder": "e.g. mike@example.com",
    "employees.roleLabel": "Role",
    "employees.roleHelpAdmin":
      "Full unrestricted access to every section, payroll, timetable, employees, and role/privilege management.",
    "employees.roleHelpManager":
      "Admin-configurable privileges. Pick initial privileges below or adjust them anytime from the Access tab.",
    "employees.roleHelpAccountant":
      "Pre-assigned privileges: view worked hours, full payroll management, pay rates, employee payments, PDF invoices, and email delivery.",
    "employees.roleHelpEmployee":
      "Standard employee access: view schedule, check private earnings, and submit shift requests.",
    "employees.roleLockedEmployee":
      "Managers can only create Employee accounts. Only an Admin can assign elevated roles.",
    "employees.managerPrivilegesLabel": "Initial manager privileges",
    "employees.includeInTimetable":
      "Also include in shift schedule & payroll list",
    "employees.payTypeLabel": "Pay scheme",
    "employees.payTypeShift": "Per shift (default: half / full shift)",
    "employees.payTypeHourly": "Hourly rate (€/hr)",
    "employees.hourlyRateLabel": "Hourly rate (€ / hour)",
    "employees.hourlyRatePlaceholder": "e.g. 10.00",
    "employees.errorCannotDeleteElevated":
      "Only an admin can remove this profile.",
    "employees.creating": "Creating access...",
    "employees.createSubmit": "Add & create access",
    "employees.errorManagerOnly": "Only a manager can add employees.",
    "employees.errorAlreadyExists":
      "An employee with access already exists for this email.",
    "employees.errorLoad": "Could not load employees.",
    "employees.errorDelete": "Could not delete employee.",
    "employees.errorRollback":
      "Account created but profile was not completed. Contact the Firebase administrator before retrying with this email.",
    "employees.noticeCreatedEmailSent":
      "Access created for {name}. We sent a password setup email to {email}.",
    "employees.noticeCreatedNoEmail":
      "Access created for {name}, but the email could not be sent. The employee can use “Forgot password?” on the login screen.",
    "employees.deleteConfirmBase":
      "Delete {name}? Their app access will also be removed.",
    "employees.deleteConfirmShifts":
      "\n\nThis employee has {count} {unit}. Their shifts will also be deleted.",

    // Hours
    "hours.title": "Hours",
    "hours.subtitle": "Worked hours and days",
    "hours.days": "days",
    "hours.totalHours": "total hours",

    // Employee Private Earnings
    "earnings.title": "My earnings",
    "earnings.subtitle": "Personal summary of your worked hours, shifts, and pay",
    "earnings.unlinkedTitle": "Schedule profile not linked yet",
    "earnings.unlinkedBody":
      "Your account is not linked to an employee schedule record yet. Ask your manager to link your email.",
    "earnings.modeMonthly": "Monthly",
    "earnings.modeCustom": "Custom range",
    "earnings.prevMonth": "Previous month",
    "earnings.nextMonth": "Next month",
    "earnings.lastWeek": "Last week",
    "earnings.last14Days": "Last 14 days",
    "earnings.lastMonth": "Last month",
    "earnings.from": "From",
    "earnings.to": "To",
    "earnings.invalidRange":
      "Select a valid date range (start date must be on or before end date).",
    "earnings.totalForPeriod": "Total earnings · {period}",
    "earnings.workedHours": "Hours worked",
    "earnings.shiftSplit": "{half} half · {full} full",
    "earnings.breakdownTitle": "Shift breakdown",
    "earnings.noShifts": "No shifts recorded in the selected period.",
    "earnings.colDate": "Date",
    "earnings.colTime": "Time",
    "earnings.colDepartment": "Department",
    "earnings.colDuration": "Duration",
    "earnings.colType": "Type",
    "earnings.colAmount": "Pay",
    "earnings.tierHalf": "Half shift",
    "earnings.tierFull": "Full shift",
    "earnings.tierHourly": "Hourly",
    "earnings.schemeHourly": "Hourly rate ({rate}/hr)",
    "earnings.schemeShift": "Per shift (≤ {hours}h: {half} / > {hours}h: {full})",
    "earnings.footerTotal": "Total ({hours})",

    // Requests
    "requests.titleManager": "Requests",
    "requests.titleEmployee": "My requests",
    "requests.subtitleManager": "Review employee requests",
    "requests.subtitleEmployee": "Request time off or shift changes",
    "requests.newButton": "+ New request",
    "requests.emptyTitle": "No requests",
    "requests.emptyManager": "There are no employee requests yet.",
    "requests.emptyEmployee": "You haven't submitted any requests yet.",
    "requests.typeDayOff": "Day Off",
    "requests.typeShiftChange": "Shift Change",
    "requests.typeShiftSwap": "Shift Swap",
    "requests.statusPending": "Pending",
    "requests.statusApproved": "Approved",
    "requests.statusRejected": "Rejected",
    "requests.statusExpired": "Expired",
    "requests.expiredNotice":
      "The shift or requested time has already started or passed: this request can no longer be approved.",
    "requests.requestedDate": "Requested date",
    "requests.employeeShift": "{name}'s shift",
    "requests.yourShift": "Your shift",
    "requests.swapWith": "Swap with",
    "requests.theirShift": "Their shift",
    "requests.originalShift": "Original shift",
    "requests.currentShift": "Current shift",
    "requests.requestedShift": "Requested shift",
    "requests.reason": "Reason",
    "requests.managerComment": "Manager comment",
    "requests.reject": "Reject",
    "requests.approve": "Approve",
    "requests.approveTitle": "Approve request",
    "requests.rejectTitle": "Reject request",
    "requests.commentPlaceholder": "Add a comment...",
    "requests.approvedNotice": "Request approved and timetable updated.",
    "requests.rejectedNotice": "Request rejected.",
    "requests.errorLoad": "Could not load requests.",
    "requests.errorLoadOwn": "Could not load your requests.",
    "requests.errorDuplicate":
      "You already have a pending request for this shift.",
    "requests.errorCreate": "Could not submit request.",
    "requests.errorApprove": "Could not approve request.",
    "requests.errorReject": "Could not reject request.",
    "requests.errorEmployeeNotFound":
      "Could not find this employee in the timetable. Link the employee record to their login email first.",
    "requests.errorShiftNotFound":
      "The original shift no longer exists in the timetable.",
    "requests.errorShiftStartedOrPast":
      "Cannot request or approve changes for a shift that has already started or passed.",
    "requests.errorProposedTimePast":
      "The requested start time has already passed.",
    "requests.errorNoChange":
      "Choose a different time from the current shift.",
    "requests.errorOwnershipChanged":
      "This shift was reassigned in the meantime and no longer belongs to the same employee.",
    "requests.errorSwapSameEmployee":
      "Select a shift belonging to a different employee.",
    "requests.errorChangeMissing":
      "The shift change request is missing a shift or proposed time.",
    "requests.errorChangeTooLong":
      "The requested duration exceeds 16 hours. Check start and end times.",
    "requests.errorChangeOverlap":
      "The new time overlaps another shift for this employee.",
    "requests.errorSwapMissing":
      "The shift swap request is missing one of the shifts.",
    "requests.errorSwapNotFound":
      "One of the shifts in this swap could not be found.",
    "requests.errorSwapOverlap":
      "This swap would create overlapping shifts for one of the employees.",
    "requests.errorUnsupportedType": "Unsupported request type: {type}",

    // New Request Modal
    "newRequest.title": "New request",
    "newRequest.subtitle": "Select one of your scheduled shifts",
    "newRequest.noShiftsTitle": "No shifts scheduled",
    "newRequest.noShiftsBody":
      "You don't currently have any upcoming shifts you can submit a request for.",
    "newRequest.selectShift": "Select your shift",
    "newRequest.chooseShift": "Choose a shift...",
    "newRequest.selectedShift": "Selected shift",
    "newRequest.dayOffDesc": "Request a day off for this shift",
    "newRequest.shiftChangeDesc": "Request different working hours",
    "newRequest.shiftSwapDesc": "Swap this shift with another employee",
    "newRequest.newStart": "New start time",
    "newRequest.newEnd": "New end time",
    "newRequest.chooseEmployee": "Choose an employee...",
    "newRequest.chooseTheirShift": "Choose their shift...",
    "newRequest.reasonPlaceholderChange":
      "Why do you need different working hours?",
    "newRequest.reasonPlaceholderDayOff":
      "Why do you need this day off?",
    "newRequest.important": "Important",
    "newRequest.warning":
      "Submitting a request does not change the official timetable. A manager must approve it first.",
    "newRequest.noSwapShifts":
      "This employee has no upcoming shifts available for a swap.",
    "newRequest.reasonPlaceholderSwap":
      "Add any details about the swap...",
    "newRequest.errorProposedTimePast":
      "The proposed start time has already passed for today.",
    "newRequest.errorNoChange":
      "Change the start or end time from the current shift.",
    "newRequest.submitting": "Submitting...",
    "newRequest.submit": "Submit request",

    // Shift Presets
    "presets.title": "Shift presets",
    "presets.subtitle": "Manage reusable shift templates for each department.",
    "presets.add": "+ Add preset",
    "presets.configuredTitle": "Configured presets",
    "presets.configuredSubtitle":
      "Select reusable times when creating a new shift.",
    "presets.emptyTitle": "No shift presets",
    "presets.emptyBody":
      "Create your first shift preset to speed up timetable scheduling.",
    "presets.createFirst": "+ Create first preset",
    "presets.departmentPrefix": "Department:",
    "presets.durationPrefix": "Duration:",
    "presets.editTitle": "Edit shift preset",
    "presets.newTitle": "New shift preset",
    "presets.nameLabel": "Preset name",
    "presets.namePlaceholder": "e.g. Bar 1",
    "presets.departmentLabel": "Department",
    "presets.nameRequired": "Enter a name for the preset.",
    "presets.tooLongAlert":
      "Duration exceeds 16 hours. Check start and end times.",
    "presets.deleteConfirm": "Delete this shift preset?",
    "presets.errorLoad": "Could not load shift presets.",
    "presets.errorCreate": "Could not create shift preset.",
    "presets.errorUpdate": "Could not update shift preset.",
    "presets.errorDelete": "Could not delete shift preset.",

    // Notifications
    "notifications.title": "Notifications",
    "notifications.subtitle": "Updates from VOLUME",
    "notifications.emptyTitle": "No notifications",
    "notifications.emptyBody": "You are all caught up.",
    "notifications.badgeTimetable": "Timetable",

    // Payroll RBAC
    "payroll.subtitleFull":
      "Automatic calculation from shifts & hours · Manage rates, payments, and PDF invoices",
    "payroll.subtitleReadOnly":
      "Automatic calculation from shifts & hours · Read-only access",
    "payroll.readOnlyBanner":
      "Read-only mode: you can inspect amounts and shift breakdowns. Only an Admin, Accountant, or Manager with “Handle payroll & payments” permission can edit rates or confirm payments.",
    "payroll.errorNoHandlePermission":
      "You do not have permission to edit rates or send payroll invoices.",

    // Admin Permissions View
    "permissions.title": "Roles & Permissions",
    "permissions.subtitle":
      "Manage user roles and grant tailored privileges to managers",
    "permissions.addUser": "+ Add user",
    "permissions.kpiAdmins": "Admins",
    "permissions.kpiManagers": "Managers",
    "permissions.kpiAccountants": "Accountants",
    "permissions.kpiEmployees": "Employees",
    "permissions.managersSectionTitle": "Manager Privileges",
    "permissions.managersSectionSubtitle":
      "Toggle in real time what each manager is allowed to view and modify.",
    "permissions.noManagersTitle": "No managers yet",
    "permissions.noManagersBody":
      "Add a new user with the Manager role or change an existing user’s role below to configure custom privileges.",
    "permissions.allUsersTitle": "All Accounts & Roles",
    "permissions.allUsersSubtitle":
      "Assign or update each user’s role. Admins always have full access; Accountants have pre-assigned payroll and payment privileges.",
    "permissions.filterAll": "All",
    "permissions.roleSelectLabel": "Role",
    "permissions.selfAdminLocked":
      "You cannot remove your own admin role.",
    "permissions.permManageCalendar": "Add & update calendar",
    "permissions.permManageCalendarDesc":
      "Create, edit, and delete shifts, publish the schedule, share on WhatsApp, and manage shift presets.",
    "permissions.permManageRequests": "Manage shift requests",
    "permissions.permManageRequestsDesc":
      "Review all employee requests and approve or reject time off, shift changes, and shift swaps.",
    "permissions.permManageEmployees": "Manage employees & hours",
    "permissions.permManageEmployeesDesc":
      "View worked hours summaries and add or remove employee accounts.",
    "permissions.permViewPayroll": "View payroll",
    "permissions.permViewPayrollDesc":
      "Inspect payroll totals, worked hours, and shift breakdowns in read-only mode.",
    "permissions.permHandlePayroll": "Handle payroll & payments",
    "permissions.permHandlePayrollDesc":
      "Edit default and individual rates, mark payments, download PDF invoices, and send automated emails.",
    "permissions.summaryFullAccess": "Full access to all sections",
    "permissions.summaryAccountant":
      "Pre-assigned: Hours · View payroll · Handle payroll & payments",
    "permissions.summaryEmployee":
      "Personal schedule · My earnings · My requests",
    "permissions.summaryNoPrivileges":
      "No manager privileges enabled (read-only)",
    "permissions.activeCount": "{count} enabled",
    "permissions.updatedNotice": "Permissions updated for {name}.",
    "permissions.roleUpdatedNotice": "{name}’s role updated to {role}.",
    "permissions.errorUpdate":
      "Could not update role or permissions. Verify that firestore.rules is published.",
    "permissions.emptyUsers": "No users match this filter.",

    // Error Boundary
    "errorBoundary.title": "Something went wrong",
    "errorBoundary.body":
      "This section failed to load properly. Your data was not modified.",
    "errorBoundary.reload": "Reload page"
  }
};

export function translate(lang, key, params = {}) {
  const normalized = normalizeLanguage(lang);
  const template =
    TRANSLATIONS[normalized]?.[key] ??
    TRANSLATIONS[DEFAULT_LANGUAGE]?.[key] ??
    key;

  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match
  );
}
