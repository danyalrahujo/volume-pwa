import "./App.css";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";

import React, { useEffect, useRef, useState } from "react";
import { auth, db, firebaseConfig, messagingPromise } from "./firebase";
import { deleteApp, initializeApp } from "firebase/app";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import TimetableView from "./components/TimetableView.jsx";
import EmployeesView from "./components/EmployeesView.jsx";
import HoursView from "./components/HoursView.jsx";
import RequestsView from "./components/RequestsView.jsx";
import ShiftPresetsView from "./components/ShiftPresets.jsx";
import NotificationsView from "./components/NotificationsView.jsx";
import PayrollView from "./components/PayrollView.jsx";
import ShiftEditor from "./components/ShiftEditor.jsx";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  inMemoryPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { getToken } from "firebase/messaging";
import {
  durationMinutes,
  formatDateInput,
  sameDay,
  shiftsOverlap,
  startOfDay
} from "./lib/time.js";
import {
  generateTemporaryPassword,
  isValidEmailAddress,
  provisioningErrorMessage
} from "./lib/employeeProvisioning.js";
import {
  DEFAULT_PAYROLL_SETTINGS,
  normalizeEmployeePayConfig,
  normalizePayrollDefaults
} from "./lib/payroll.js";

const PAYROLL_STORAGE_KEY = "volume.payrollSettings.v1";

function loadLocalPayrollState() {
  try {
    const raw = window.localStorage.getItem(PAYROLL_STORAGE_KEY);
    if (!raw) {
      return { defaults: DEFAULT_PAYROLL_SETTINGS, employees: {} };
    }
    const parsed = JSON.parse(raw);
    const normalizedEmployees = {};
    if (parsed?.employees && typeof parsed.employees === "object") {
      Object.entries(parsed.employees).forEach(([id, cfg]) => {
        normalizedEmployees[id] = normalizeEmployeePayConfig(cfg);
      });
    }
    return {
      defaults: normalizePayrollDefaults(parsed?.defaults),
      employees: normalizedEmployees
    };
  } catch {
    return { defaults: DEFAULT_PAYROLL_SETTINGS, employees: {} };
  }
}

function saveLocalPayrollState(defaults, employeesMap) {
  try {
    window.localStorage.setItem(
      PAYROLL_STORAGE_KEY,
      JSON.stringify({ defaults, employees: employeesMap })
    );
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

function isManagerProfile(profile) {
  return profile?.role === "manager";
}


// ============================================================
// APP
// ============================================================

function App() {

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

const [employees, setEmployees] = useState([]);
const [shifts, setShifts] = useState([]);
const [shiftPresets, setShiftPresets] = useState([]);
const [requests, setRequests] = useState([]);
const [notifications, setNotifications] =
  useState([]);

  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [signingIn, setSigningIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginNotice, setLoginNotice] = useState("");
  const [sendingReset, setSendingReset] = useState(false);
  const [error, setError] = useState("");

  const [month, setMonth] = useState(
    new Date()
  );

  const [activeTab, setActiveTab] =
    useState("timetable");
  const employeeLinkAttemptRef = useRef("");
    useEffect(() => {
  const handleServiceWorkerMessage = (event) => {
    if (event.data?.type === "VOLUME_NOTIFICATION_OPEN") {
      setActiveTab("timetable");
    }
  };

  navigator.serviceWorker?.addEventListener(
    "message",
    handleServiceWorkerMessage
  );

  return () => {
    navigator.serviceWorker?.removeEventListener(
      "message",
      handleServiceWorkerMessage
    );
  };
}, []);
    useEffect(() => {
  const handleNotificationOpen = () => {
    setActiveTab("timetable");
  };

  window.addEventListener("volume-notification-open", handleNotificationOpen);

  return () => {
    window.removeEventListener(
      "volume-notification-open",
      handleNotificationOpen
    );
  };
}, []);

  const [selectedShift, setSelectedShift] =
    useState(null);

  const [showEditor, setShowEditor] =
    useState(false);

  const [editorDate, setEditorDate] =
    useState(new Date());
    const [editorDepartment, setEditorDepartment] =
  useState("Bar");

  const [showAddEmployee, setShowAddEmployee] =
    useState(false);

  const [newEmployeeName, setNewEmployeeName] =
    useState("");
    const [newEmployeeEmail, setNewEmployeeEmail] =
  useState("");
  const [newEmployeePayType, setNewEmployeePayType] = useState("shift");
  const [newEmployeeHourlyRate, setNewEmployeeHourlyRate] = useState("");
  const [addingEmployee, setAddingEmployee] = useState(false);
  const [appNotice, setAppNotice] = useState("");

  const [payrollDefaults, setPayrollDefaults] = useState(
    () => loadLocalPayrollState().defaults
  );
  const [employeePayConfigs, setEmployeePayConfigs] = useState(
    () => loadLocalPayrollState().employees
  );
  const [payrollSyncWarning, setPayrollSyncWarning] = useState("");
  const [pushGranted, setPushGranted] = useState(
    () =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );
    async function enablePushNotifications() {
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setError("Le notifiche non sono supportate su questo dispositivo.");
        return;
      }

      const messaging = await messagingPromise;
      if (!messaging) {
        setError("Le notifiche non sono supportate su questo browser.");
        return;
      }

      const permission =
        await Notification.requestPermission();

      if (permission !== "granted") {
        setError("Permesso per le notifiche non concesso.");
        return;
      }

      const registration = await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}firebase-messaging-sw.js`
      );

      const token = await getToken(messaging, {
        vapidKey: "BNubueUytLgOiGi5nKi9X7cnpv-GwgQGAHoVjTFc-O_pTrMXz7tms67L5GkzXlAbPwBfBegnDvQ6xCAzrIaHeO4",
        serviceWorkerRegistration: registration
      });

      if (!token) {
        setError("Impossibile attivare le notifiche su questo dispositivo.");
        return;
      }

      await setDoc(
        doc(
          db,
          "users",
          user.uid,
          "pushTokens",
          encodeURIComponent(token)
        ),
        {
          token,
          platform: "web",
          userAgent: navigator.userAgent,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        {
          merge: true
        }
      );

      setError("");
      setPushGranted(true);
      setAppNotice("Notifiche attivate su questo dispositivo.");
    } catch (error) {
      console.error(
        "Push notification setup error:",
        error
      );
      setError("Impossibile attivare le notifiche. Riprova.");
    }
  }

  // ==========================================================
  // AUTH
  // ==========================================================

  useEffect(() => {
    let unsubscribeProfile = null;

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }

        setUser(currentUser);

        if (!currentUser) {
          setProfile(null);
          setEmployees([]);
          setShifts([]);
          setShiftPresets([]);
          setRequests([]);
          setNotifications([]);
          setLoading(false);
          return;
        }

        setLoading(true);

        unsubscribeProfile = onSnapshot(
          doc(db, "users", currentUser.uid),
          (snapshot) => {
            if (snapshot.exists()) {
              setProfile(snapshot.data());
              setError("");
            } else {
              setProfile(null);
              setError("Il tuo profilo VOLUME non è stato trovato o non è più attivo.");
            }
            setLoading(false);
          },
          (err) => {
            console.error("Profile error:", err);
            setError("Impossibile caricare il tuo profilo VOLUME.");
            setLoading(false);
          }
        );
      }
    );

    return () => {
      unsubscribe();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);


  // ==========================================================
  // EMPLOYEES
  // ==========================================================

  useEffect(() => {

    if (!user || !profile) {
      return;
    }

    const employeesQuery =
      query(
        collection(
          db,
          "employees"
        ),
        orderBy("name")
      );

    const unsubscribe =
      onSnapshot(
        employeesQuery,
        (snapshot) => {

          const loaded =
            snapshot.docs.map(
              (document) => ({

                id:
                  document.id,

                name:
  document.data().name || "",

email:
  document.data().email || "",

authUID:
  document.data().authUID || null

              })
            );

          setEmployees(loaded);
        },
        (err) => {

          console.error(
            "Employees error:",
            err
          );

          setError(
            "Impossibile caricare i dipendenti."
          );
        }
      );

    return () => unsubscribe();

  }, [user, profile]);


  // Link a signed-in employee to their timetable record by email, once.
  // Firestore Rules only allow this single-field self-link update.
  useEffect(() => {
    if (!user || !profile || isManagerProfile(profile)) {
      return;
    }
    if (employees.some((employee) => employee.authUID === user.uid)) {
      return;
    }
    const email = user.email?.trim().toLowerCase();
    if (!email) {
      return;
    }
    const candidate = employees.find(
      (employee) =>
        !employee.authUID &&
        employee.email?.trim().toLowerCase() === email
    );
    if (!candidate) {
      return;
    }
    const attemptKey = `${user.uid}:${candidate.id}`;
    if (employeeLinkAttemptRef.current === attemptKey) {
      return;
    }
    employeeLinkAttemptRef.current = attemptKey;

    updateDoc(doc(db, "employees", candidate.id), {
      authUID: user.uid,
      updatedAt: serverTimestamp()
    }).catch((err) => {
      console.error("Could not link employee profile:", err);
    });
  }, [user, profile, employees]);


  // ==========================================================
  // SHIFTS
  // ==========================================================

  useEffect(() => {

    if (!user) {
      return;
    }

    const shiftsQuery =
      query(
        collection(
          db,
          "shifts"
        ),
        orderBy("date")
      );

    const unsubscribe =
      onSnapshot(
        shiftsQuery,
        (snapshot) => {

          const loaded =
            snapshot.docs.map(
              (document) => {

                const data =
                  document.data();

                return {

                  id:
                    document.id,

                  employeeID:
                    data.employeeID,

                  date:
                    data.date?.toDate()
                    || new Date(),

                  start:
                    data.start ?? 780,

                  end:
                    data.end ?? 1320,

                  department:
                    data.department
                    || "Bar",
                    departments:

                    data.departments

                    || [data.department || "Bar"]

                };
              }
            );

          setShifts(loaded);
        },
        (err) => {

          console.error(
            "Shifts error:",
            err
          );

          setError(
            "Could not load shifts."
          );
        }
      );

    return () => unsubscribe();

  }, [user]);


// ==========================================================
// SHIFT PRESETS
// ==========================================================

useEffect(() => {

  if (!user) {
    return;
  }

  const presetsQuery =
    query(
      collection(
        db,
        "shiftPresets"
      ),
      orderBy("department")
    );

  const unsubscribe =
    onSnapshot(
      presetsQuery,
      (snapshot) => {

        const loaded =
          snapshot.docs.map(
            (document) => {

              const data =
                document.data();

              return {

                id:
                  document.id,

                name:
                  data.name || "",

                department:
                  data.department || "Bar",

                start:
                  data.start ?? 780,

                end:
                  data.end ?? 1320,

                active:
                  data.active !== false

              };

            }
          );
        setShiftPresets(loaded);

      },
      (err) => {

        console.error(
          "Shift presets error:",
          err
        );

        setError(
          "Could not load shift presets."
        );

      }
    );

  return () => unsubscribe();

}, [user]);





  // ==========================================================
// REQUESTS
// ==========================================================

useEffect(() => {

  if (!user || !profile) {
    return;
  }

  let unsubscribe;

  if (profile.role === "manager") {

    const requestsQuery =
      query(
        collection(
          db,
          "requests"
        ),
        orderBy(
          "createdAt",
          "desc"
        )
      );

    unsubscribe =
      onSnapshot(
        requestsQuery,
        (snapshot) => {

          const loaded =
            snapshot.docs.map(
              (document) => {

                const data =
                  document.data();

                return {

                  id:
                    document.id,

                  employeeID:
                    data.employeeID,

                  type:
                    data.type || "Day Off",

                  shiftID:
                    data.shiftID || null,

                  requestedDate:
                    data.requestedDate?.toDate()
                    || null,

                  proposedStart:
                    data.proposedStart
                    ?? null,

                  proposedEnd:
                    data.proposedEnd
                    ?? null,

                  replacementEmployeeID:
                    data.replacementEmployeeID
                    || null,

                  replacementShiftID:
                    data.replacementShiftID
                    || null,

                  reason:
                    data.reason || "",

                  status:
                    data.status || "pending",

                  createdAt:
                    data.createdAt?.toDate()
                    || new Date(),

                  reviewedAt:
                    data.reviewedAt?.toDate()
                    || null,

                  managerComment:
                    data.managerComment
                    || ""

                };
              }
            );

          setRequests(loaded);
        },
        (err) => {

          console.error(
            "Manager requests error:",
            err
          );

          setError(
            "Could not load requests."
          );
        }
      );

  } else {

    const requestsQuery =
      query(
        collection(
          db,
          "requests"
        ),
        where(
          "employeeID",
          "==",
          user.uid
        )
      );

    unsubscribe =
      onSnapshot(
        requestsQuery,
        (snapshot) => {

          const loaded =
            snapshot.docs
              .map(
                (document) => {

                  const data =
                    document.data();

                  return {

                    id:
                      document.id,

                    employeeID:
                      data.employeeID,

                    type:
                      data.type || "Day Off",

                    shiftID:
                      data.shiftID || null,

                    requestedDate:
                      data.requestedDate?.toDate()
                      || null,

                    proposedStart:
                      data.proposedStart
                      ?? null,

                    proposedEnd:
                      data.proposedEnd
                      ?? null,

                    replacementEmployeeID:
                      data.replacementEmployeeID
                      || null,

                    replacementShiftID:
                      data.replacementShiftID
                      || null,

                    reason:
                      data.reason || "",

                    status:
                      data.status || "pending",

                    createdAt:
                      data.createdAt?.toDate()
                      || new Date(),

                    reviewedAt:
                      data.reviewedAt?.toDate()
                      || null,

                    managerComment:
                      data.managerComment
                      || ""

                  };
                }
              )
              .sort(
                (a, b) =>
                  b.createdAt -
                  a.createdAt
              );

          setRequests(loaded);
        },
        (err) => {

          console.error(
            "Employee requests error:",
            err
          );

          setError(
            "Could not load your requests."
          );
        }
      );
  }

  return () => {

    if (unsubscribe) {
      unsubscribe();
    }
  };

}, [user, profile]);
useEffect(() => {

  if (!user || !profile) {
    return;
  }

  const notificationsQuery =
    query(
      collection(db, "notifications"),
      orderBy("createdAt", "desc")
    );

  const unsubscribe =
    onSnapshot(
      notificationsQuery,
      (snapshot) => {

        const notificationList =
          snapshot.docs.map(
            (document) => {

              const data =
                document.data();

              return {
                id: document.id,
                type:
                  data.type || "",
                title:
                  data.title || "",
                message:
                  data.message || "",
                publicationID:
                  data.publicationID || null,
                read:
                  data.read || false,
                createdAt:
                  data.createdAt || null
              };
            }
          );

        setNotifications(
          notificationList
        );
      },
      (error) => {

        console.error(
          "Notifications listener error:",
          error
        );
      }
    );

  return () => unsubscribe();

}, [user, profile]);


  // ==========================================================
  // PAYROLL SETTINGS (MANAGER ONLY)
  // ==========================================================

  useEffect(() => {
    if (!user || !isManagerProfile(profile)) {
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, "payrollSettings"),
      (snapshot) => {
        let nextDefaults = loadLocalPayrollState().defaults;
        const nextEmployees = {};

        snapshot.docs.forEach((document) => {
          const data = document.data();
          if (document.id === "defaults") {
            nextDefaults = normalizePayrollDefaults(data);
          } else if (document.id.startsWith("employee_")) {
            const employeeId =
              data.employeeId || document.id.slice("employee_".length);
            nextEmployees[employeeId] = normalizeEmployeePayConfig(data);
          }
        });

        setPayrollDefaults(nextDefaults);
        setEmployeePayConfigs(nextEmployees);
        saveLocalPayrollState(nextDefaults, nextEmployees);
        setPayrollSyncWarning("");
      },
      (err) => {
        console.warn("Payroll settings listener fallback to local:", err);
        if (err?.code === "permission-denied") {
          setPayrollSyncWarning(
            "Le tariffe sono salvate in locale su questo dispositivo. Pubblica le nuove regole Firestore (firestore.rules) per sincronizzarle tra dispositivi e abilitare l’invio automatico delle email."
          );
        }
      }
    );

    return () => unsubscribe();
  }, [user, profile]);


  // ==========================================================
  // LOGIN
  // ==========================================================

  async function handleLogin(event) {

    event.preventDefault();

    const cleanEmail =
      email.trim();

    if (
      !cleanEmail ||
      !password
    ) {
      return;
    }

    setSigningIn(true);
    setError("");
    setLoginNotice("");

    try {

      await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

    } catch (err) {

      console.error(err);

      if (
        err.code ===
        "auth/invalid-credential"
      ) {

        setError(
          "Email o password non corretti."
        );

      } else if (
        err.code ===
        "auth/invalid-email"
      ) {

        setError(
          "Inserisci un indirizzo email valido."
        );

      } else {

        setError(
          "Accesso non riuscito. Riprova."
        );
      }

    } finally {

      setSigningIn(false);
    }
  }


  async function handleForgotPassword() {
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setLoginNotice("");
      setError("Inserisci la tua email, poi tocca \"Password dimenticata?\".");
      return;
    }

    setSendingReset(true);
    setError("");
    setLoginNotice("");

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (err) {
      // Deliberately generic: do not reveal whether the account exists.
      console.error(err);
    } finally {
      setSendingReset(false);
      setLoginNotice(
        "Se esiste un account con questa email, riceverai un link per reimpostare la password."
      );
    }
  }


  // ==========================================================
  // SIGN OUT
  // ==========================================================

  async function handleSignOut() {

    try {

      await signOut(auth);

      setActiveTab("timetable");

    } catch (err) {

      console.error(err);
    }
  }


  // ==========================================================
  // SHIFT EDITOR
  // ==========================================================

 function openAddShift(date, department = "Bar") {
  setSelectedShift(null);
  setEditorDate(date);
  setEditorDepartment(department);
  setShowEditor(true);
}


  function openEditShift(shift) {

    setSelectedShift(shift);
    setEditorDate(shift.date);
    setShowEditor(true);
  }


  // ==========================================================
  // SAVE SHIFT
  // ==========================================================

  async function saveShift({
  employeeID,
  date,
  dates,
  start,
  end,
  department,
  departments
}) {
  if (!isManagerProfile(profile)) {
    setError("Solo un manager può modificare i turni.");
    return;
  }

  const startMinutes = Number(start);
  const endMinutes = Number(end);
  const cleanDepartments = departments?.length
    ? departments
    : department
      ? [department]
      : [];

  if (
    !employeeID ||
    !Number.isInteger(startMinutes) ||
    !Number.isInteger(endMinutes) ||
    startMinutes < 0 ||
    startMinutes >= 1440 ||
    endMinutes < 0 ||
    endMinutes >= 1440 ||
    cleanDepartments.length === 0
  ) {
    setError("Controlla dipendente, orario e dipartimento del turno.");
    return;
  }

  const requestedDates = dates?.length ? dates : [date];
  const uniqueDates = [
    ...new Map(
      requestedDates
        .filter((shiftDate) => shiftDate && !Number.isNaN(shiftDate.getTime()))
        .map((shiftDate) => [formatDateInput(shiftDate), startOfDay(shiftDate)])
    ).values()
  ];

  if (uniqueDates.length === 0) {
    setError("Seleziona almeno una data valida.");
    return;
  }

  if (durationMinutes(startMinutes, endMinutes) > 16 * 60) {
    setError(
      "La durata del turno supera le 16 ore. Controlla orario di inizio e fine."
    );
    return;
  }

  const hasOverlap = shifts.some(
    (shift) =>
      shift.employeeID === employeeID &&
      shift.id !== selectedShift?.id &&
      uniqueDates.some((shiftDate) =>
        shiftsOverlap(
          { date: shiftDate, start: startMinutes, end: endMinutes },
          shift
        )
      )
  );

  if (hasOverlap) {
    setError(
      "Questo dipendente ha già un turno che si sovrappone all'orario selezionato."
    );
    return;
  }

  const isEditing = Boolean(selectedShift?.id);

  try {
    const batch = writeBatch(db);

    for (const shiftDate of uniqueDates) {
      const id = isEditing ? selectedShift.id : crypto.randomUUID();
      batch.set(
        doc(db, "shifts", id),
        {
          employeeID,
          date: Timestamp.fromDate(shiftDate),
          start: startMinutes,
          end: endMinutes,
          department: cleanDepartments[0],
          departments: cleanDepartments,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    }

    await batch.commit();
    setError("");
    setShowEditor(false);
    setSelectedShift(null);
  } catch (err) {
    console.error(err);
    setError("Impossibile salvare il turno.");
  }
}

  // ==========================================================
  // DELETE SHIFT
  // ==========================================================

  async function deleteShift(shift) {

    const confirmed =
      window.confirm(
        "Eliminare questo turno?"
      );

    if (!confirmed) {
      return;
    }

    try {

      await deleteDoc(
        doc(
          db,
          "shifts",
          shift.id
        )
      );

      setShowEditor(false);
      setSelectedShift(null);

    } catch (err) {

      console.error(err);

      setError(
        "Impossibile eliminare il turno."
      );
    }
  }


    // ==========================================================
  // SHIFT PRESETS
  // ==========================================================

  async function addPreset(preset) {

    try {

      await addDoc(
        collection(
          db,
          "shiftPresets"
        ),
        {
          name: preset.name,
          department: preset.department,
          start: preset.start,
          end: preset.end,
          active:
            preset.active !== false,
          updatedAt:
            serverTimestamp()
        }
      );

    } catch (err) {

      console.error(err);

      setError(
        "Could not create shift preset."
      );

      throw err;
    }
  }


  async function updatePreset(
    presetID,
    preset
  ) {

    try {

      await updateDoc(
        doc(
          db,
          "shiftPresets",
          presetID
        ),
        {
          name: preset.name,
          department:
            preset.department,
          start: preset.start,
          end: preset.end,
          active:
            preset.active !== false,
          updatedAt:
            serverTimestamp()
        }
      );

    } catch (err) {

      console.error(err);

      setError(
        "Could not update shift preset."
      );

      throw err;
    }
  }


  async function deletePreset(
    presetID
  ) {

    const confirmed =
      window.confirm(
        "Eliminare questo turno predefinito?"
      );

    if (!confirmed) {
      return;
    }

    try {

      await deleteDoc(
        doc(
          db,
          "shiftPresets",
          presetID
        )
      );

    } catch (err) {

      console.error(err);

      setError(
        "Could not delete shift preset."
      );

      throw err;
    }
  }

  // ==========================================================
// CREATE REQUEST
// ==========================================================
async function createDayOffRequest({
  shift,
  requestType,
  newStart,
  newEnd,
  swapEmployeeID,
  swapShiftID,
  reason
}) {

  if (!user || !shift) {
    return;
  }

  try {

    // -------------------------------------------------------
    // Prevent duplicate pending requests
    // -------------------------------------------------------

    const existingRequestsSnapshot = await getDocs(
      query(
        collection(db, "requests"),
        where("employeeID", "==", user.uid),
        where("status", "==", "pending")
      )
    );

    const duplicateRequest =
      existingRequestsSnapshot.docs.some(
        (document) => {

          const data =
            document.data();

          // Same shift + same request type
          if (
            data.shiftID === shift.id &&
            data.type === requestType
          ) {

            // For Shift Swap, also require
            // the same employee and replacement shift.
            if (
              requestType === "Shift Swap"
            ) {

              return (
                data.replacementEmployeeID ===
                  swapEmployeeID &&
                data.replacementShiftID ===
                  swapShiftID
              );

            }

            return true;
          }

          return false;
        }
      );

    if (duplicateRequest) {

      setError(
        "Hai già una richiesta in attesa per questo turno."
      );

      return;
    }

    const requestID =
      crypto.randomUUID();

    await setDoc(
      doc(
        db,
        "requests",
        requestID
      ),
      {

        employeeID:
          user.uid,

        type:
          requestType,

        shiftID:
          shift.id,

        requestedDate:
          Timestamp.fromDate(
            startOfDay(
              shift.date
            )
          ),

        proposedStart:
  requestType === "Shift Change"
    ? newStart
    : shift.start,

proposedEnd:
  requestType === "Shift Change"
    ? newEnd
    : shift.end,

        reason:
          reason.trim(),


          replacementEmployeeID:
  requestType === "Shift Swap"
    ? swapEmployeeID
    : null,

replacementShiftID:
  requestType === "Shift Swap"
    ? swapShiftID
    : null,

        status:
          "pending",

        createdAt:
          serverTimestamp()

      }
    );

  } catch (err) {

    console.error(
      "Errore di richiesta di creazione:",
      err
    );

    setError(
      "Impossibile inviare la richiesta."
    );

    throw err;
  }
}

// ==========================================================
// APPROVE REQUEST
// ==========================================================

async function approveRequest(
  request,
  managerComment = ""
) {
  if (!isManagerProfile(profile) || request.status !== "pending") {
    return;
  }

  try {
    const userProfileSnapshot = await getDoc(
      doc(db, "users", request.employeeID)
    );
    const requesterProfile = userProfileSnapshot.data() || {};
    const requesterEmail = requesterProfile.email?.trim().toLowerCase();
    const requesterName = requesterProfile.name?.trim().toLowerCase();

    let timetableEmployee = employees.find(
      (employee) => employee.authUID === request.employeeID
    );

    if (!timetableEmployee && requesterEmail) {
      timetableEmployee = employees.find(
        (employee) =>
          employee.email?.trim().toLowerCase() === requesterEmail
      );
    }

    if (!timetableEmployee && requesterName) {
      const nameMatches = employees.filter(
        (employee) =>
          employee.name?.trim().toLowerCase() === requesterName
      );
      // Only use the legacy name match when it is unambiguous.
      if (nameMatches.length === 1) {
        timetableEmployee = nameMatches[0];
      }
    }

    if (!timetableEmployee) {
      throw new Error(
        "Impossibile trovare questo dipendente nell’orario. Collega prima la sua email di accesso."
      );
    }

    const batch = writeBatch(db);

    if (request.type === "Day Off") {
      if (request.shiftID) {
        batch.delete(doc(db, "shifts", request.shiftID));
      } else if (request.requestedDate) {
        shifts
          .filter(
            (shift) =>
              shift.employeeID === timetableEmployee.id &&
              sameDay(shift.date, request.requestedDate)
          )
          .forEach((shift) => batch.delete(doc(db, "shifts", shift.id)));
      }
    } else if (request.type === "Shift Change") {
      if (
        !request.shiftID ||
        request.proposedStart === null ||
        request.proposedEnd === null
      ) {
        throw new Error(
          "Alla richiesta di cambio turno manca il turno o il nuovo orario."
        );
      }

      if (durationMinutes(request.proposedStart, request.proposedEnd) > 16 * 60) {
        throw new Error(
          "La durata richiesta supera le 16 ore. Controlla inizio e fine."
        );
      }

      const originalShift = shifts.find(
        (shift) => shift.id === request.shiftID
      );
      if (!originalShift) {
        throw new Error(
          "Il turno originale non esiste più nell’orario."
        );
      }
      if (
        shifts.some(
          (shift) =>
            shift.id !== originalShift.id &&
            shift.employeeID === originalShift.employeeID &&
            shiftsOverlap(
              {
                date: originalShift.date,
                start: request.proposedStart,
                end: request.proposedEnd
              },
              shift
            )
        )
      ) {
        throw new Error(
          "Il nuovo orario si sovrappone a un altro turno di questo dipendente."
        );
      }

      batch.update(doc(db, "shifts", request.shiftID), {
        start: request.proposedStart,
        end: request.proposedEnd,
        updatedAt: serverTimestamp()
      });
    } else if (request.type === "Shift Swap") {
      if (!request.shiftID || !request.replacementShiftID) {
        throw new Error("Alla richiesta Shift Swap manca uno dei turni.");
      }

      const requestedShift = shifts.find(
        (shift) => shift.id === request.shiftID
      );
      const replacementShift = shifts.find(
        (shift) => shift.id === request.replacementShiftID
      );

      if (!requestedShift || !replacementShift) {
        throw new Error(
          "Uno dei turni in questo scambio non può essere trovato."
        );
      }

      const swapCreatesOverlap = [
        { shift: requestedShift, newEmployeeID: replacementShift.employeeID },
        { shift: replacementShift, newEmployeeID: requestedShift.employeeID }
      ].some(({ shift, newEmployeeID }) =>
        shifts.some(
          (other) =>
            other.id !== requestedShift.id &&
            other.id !== replacementShift.id &&
            other.employeeID === newEmployeeID &&
            shiftsOverlap(shift, other)
        )
      );

      if (swapCreatesOverlap) {
        throw new Error(
          "Questo scambio creerebbe turni sovrapposti per uno dei dipendenti."
        );
      }

      batch.update(doc(db, "shifts", request.shiftID), {
        employeeID: replacementShift.employeeID,
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, "shifts", request.replacementShiftID), {
        employeeID: requestedShift.employeeID,
        updatedAt: serverTimestamp()
      });
    } else {
      throw new Error(`Tipo di richiesta non supportato: ${request.type}`);
    }

    const cleanComment = managerComment.trim();
    const updateData = {
      status: "approvato",
      reviewedAt: serverTimestamp()
    };
    if (cleanComment) {
      updateData.managerComment = cleanComment;
    }
    batch.update(doc(db, "requests", request.id), updateData);

    // Shift changes and the approval itself now succeed or fail together.
    await batch.commit();
    setError("");
  } catch (err) {
    console.error("Approve request error:", err);
    setError(err.message || "Impossibile approvare la richiesta.");
    throw err;
  }
}

// ==========================================================
// REJECT REQUEST
// ==========================================================

async function rejectRequest(
  request,
  managerComment = ""
) {

  if (!isManagerProfile(profile)) {
    return;
  }

  if (
    request.status !==
    "pending"
  ) {
    return;
  }

  try {

    const cleanComment =
      managerComment.trim();

    const updateData = {

      status:
        "rejected",

      reviewedAt:
        serverTimestamp()

    };

    if (cleanComment) {

      updateData.managerComment =
        cleanComment;
    }

    await updateDoc(
      doc(
        db,
        "requests",
        request.id
      ),
      updateData
    );

  } catch (err) {

    console.error(
      "Reject request error:",
      err
    );

    setError(
      "Impossibile rifiutare la richiesta."
    );

    throw err;
  }
}


  // ==========================================================
  // PAYROLL SETTINGS & EMAIL QUEUE (MANAGER ONLY)
  // ==========================================================

  async function savePayrollDefaults(nextDefaults) {
    if (!isManagerProfile(profile)) {
      return;
    }
    const normalized = normalizePayrollDefaults(nextDefaults);
    setPayrollDefaults(normalized);
    saveLocalPayrollState(normalized, employeePayConfigs);

    try {
      await setDoc(
        doc(db, "payrollSettings", "defaults"),
        {
          ...normalized,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setPayrollSyncWarning("");
      setAppNotice("Tariffe predefinite aggiornate.");
    } catch (err) {
      console.warn("Payroll defaults Firestore save fallback:", err);
      if (err?.code === "permission-denied") {
        setPayrollSyncWarning(
          "Tariffe salvate su questo dispositivo. Pubblica firestore.rules per sincronizzarle tra dispositivi."
        );
      } else {
        setError("Impossibile salvare le tariffe nel database.");
      }
    }
  }

  async function saveEmployeePayConfig(employeeId, nextConfig) {
    if (!isManagerProfile(profile) || !employeeId) {
      return;
    }
    const normalized = normalizeEmployeePayConfig(nextConfig);
    const updatedMap = {
      ...employeePayConfigs,
      [employeeId]: normalized
    };
    setEmployeePayConfigs(updatedMap);
    saveLocalPayrollState(payrollDefaults, updatedMap);

    try {
      await setDoc(
        doc(db, "payrollSettings", `employee_${employeeId}`),
        {
          employeeId,
          ...normalized,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setPayrollSyncWarning("");
    } catch (err) {
      console.warn("Employee pay config Firestore save fallback:", err);
      if (err?.code === "permission-denied") {
        setPayrollSyncWarning(
          "Tariffa salvata su questo dispositivo. Pubblica firestore.rules per sincronizzarla tra dispositivi."
        );
      } else {
        setError("Impossibile salvare la tariffa del dipendente nel database.");
      }
    }
  }

  async function queuePayrollEmail(invoice) {
    if (!isManagerProfile(profile)) {
      throw new Error("Solo un manager può inviare ricevute stipendio.");
    }
    if (!invoice?.employee?.email) {
      throw new Error("Il dipendente non ha un indirizzo email.");
    }

    try {
      await addDoc(collection(db, "payrollEmailQueue"), {
        status: "pending",
        recipientEmail: invoice.employee.email,
        recipientName: invoice.employee.name,
        invoice,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      if (err?.code === "permission-denied") {
        throw new Error(
          "Permesso negato su payrollEmailQueue: pubblica le regole aggiornate in firestore.rules e configura i secret SMTP/Resend su GitHub, oppure usa “Condividi / Apri Email”."
        );
      }
      throw new Error("Impossibile accodare l’invio automatico della ricevuta.");
    }
  }


  // ==========================================================
  // ADD EMPLOYEE
  // ==========================================================

  async function addEmployee() {
    if (addingEmployee) {
      return;
    }
    if (!isManagerProfile(profile)) {
      setError("Solo un manager può aggiungere dipendenti.");
      return;
    }

    const cleanName = newEmployeeName.trim();
    const cleanEmail = newEmployeeEmail.trim().toLowerCase();
    const cleanHourlyRate = Number(newEmployeeHourlyRate);

    if (!cleanName || !cleanEmail) {
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      setError("Inserisci un indirizzo email valido.");
      return;
    }
    if (
      newEmployeePayType === "hourly" &&
      (!Number.isFinite(cleanHourlyRate) || cleanHourlyRate <= 0)
    ) {
      setError("Inserisci una paga oraria valida maggiore di 0.");
      return;
    }

    const existingEmployee = employees.find(
      (employee) =>
        employee.email?.trim().toLowerCase() === cleanEmail
    );
    if (existingEmployee?.authUID) {
      setError("Esiste già un dipendente con accesso per questa email.");
      return;
    }

    setAddingEmployee(true);
    setError("");
    setAppNotice("");

    // Create the login on a secondary Firebase app. Creating a user on the
    // main auth instance would sign the manager out and sign the new
    // employee in; the secondary app keeps the manager session untouched.
    const provisioningApp = initializeApp(
      firebaseConfig,
      `employee-provisioning-${crypto.randomUUID()}`
    );
    const provisioningAuth = getAuth(provisioningApp);
    let createdUser = null;
    let recordsCreated = false;

    try {
      // Do not persist the new employee session on the manager's device.
      await setPersistence(provisioningAuth, inMemoryPersistence);

      const credential = await createUserWithEmailAndPassword(
        provisioningAuth,
        cleanEmail,
        generateTemporaryPassword()
      );
      createdUser = credential.user;

      // Profile + timetable record are written together. If an unlinked
      // timetable employee already exists, link that record instead of
      // creating a duplicate employee.
      const targetEmployeeId = existingEmployee
        ? existingEmployee.id
        : crypto.randomUUID();
      const batch = writeBatch(db);
      batch.set(doc(db, "users", createdUser.uid), {
        name: cleanName,
        email: cleanEmail,
        role: "employee",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      if (existingEmployee) {
        batch.update(doc(db, "employees", targetEmployeeId), {
          name: cleanName,
          email: cleanEmail,
          authUID: createdUser.uid,
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(doc(db, "employees", targetEmployeeId), {
          name: cleanName,
          email: cleanEmail,
          authUID: createdUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      recordsCreated = true;

      if (newEmployeePayType === "hourly") {
        await saveEmployeePayConfig(targetEmployeeId, {
          payType: "hourly",
          hourlyRate: cleanHourlyRate,
          halfShiftPay: null,
          fullShiftPay: null,
          halfShiftMaxHours: null
        });
      }

      let emailSent = true;
      try {
        await sendPasswordResetEmail(provisioningAuth, cleanEmail);
      } catch (emailError) {
        emailSent = false;
        console.error("Set-password email error:", emailError);
      }

      setNewEmployeeName("");
      setNewEmployeeEmail("");
      setNewEmployeePayType("shift");
      setNewEmployeeHourlyRate("");
      setShowAddEmployee(false);
      setAppNotice(
        emailSent
          ? `Accesso creato per ${cleanName}. Abbiamo inviato a ${cleanEmail} un’email con il link per scegliere la password.`
          : `Accesso creato per ${cleanName}, ma l’email non è stata inviata. Il dipendente può usare “Password dimenticata?” nella schermata di accesso.`
      );
    } catch (err) {
      console.error("Employee provisioning error:", err);

      // Roll back the login if Firestore records could not be created, so a
      // retry does not collide with a half-created account.
      if (createdUser && !recordsCreated) {
        try {
          await deleteUser(createdUser);
        } catch (rollbackError) {
          console.error("Provisioning rollback error:", rollbackError);
          setError(
            "Account creato ma profilo non completato. Contatta l’amministratore Firebase prima di riprovare con questa email."
          );
          return;
        }
      }
      setError(provisioningErrorMessage(err));
    } finally {
      try {
        await signOut(provisioningAuth);
      } catch {
        // The secondary session is in-memory only; nothing else to clean up.
      }
      try {
        await deleteApp(provisioningApp);
      } catch {
        // Ignore cleanup failures; the provisioning result already stands.
      }
      setAddingEmployee(false);
    }
  }


  // ==========================================================
  // DELETE EMPLOYEE
  // ==========================================================

  async function deleteEmployee(employee) {

    const employeeShifts =
      shifts.filter(
        (shift) =>
          shift.employeeID ===
          employee.id
      );

    let message =
      `Eliminare ${employee.name}? Verrà rimosso anche il suo accesso all’app.`;

    if (
      employeeShifts.length > 0
    ) {

      message +=
        `\n\nQuesto dipendente ha ${employeeShifts.length} turn${
          employeeShifts.length === 1 ? "o" : "i"
        }. Anche i turni verranno eliminati.`;
    }

    const confirmed =
      window.confirm(message);

    if (!confirmed) {
      return;
    }

    try {
      const refs = [
        doc(db, "employees", employee.id),
        ...employeeShifts.map((shift) => doc(db, "shifts", shift.id))
      ];

      // Removing the profile revokes app access. The Firebase Auth account
      // itself cannot be deleted for another user from the client SDK, so
      // it may remain as an orphan login with no VOLUME profile. Never
      // delete a manager profile through employee deletion.
      if (employee.authUID) {
        const profileRef = doc(db, "users", employee.authUID);
        const profileSnapshot = await getDoc(profileRef);
        if (
          profileSnapshot.exists() &&
          profileSnapshot.data().role === "employee"
        ) {
          refs.push(profileRef);
        }
      }

      // Firestore batches hold at most 500 writes; chunk below that.
      for (let index = 0; index < refs.length; index += 450) {
        const batch = writeBatch(db);
        refs
          .slice(index, index + 450)
          .forEach((ref) => batch.delete(ref));
        await batch.commit();
      }
      // Clean up manager-only pay config for this employee (non-fatal).
      const remainingConfigs = { ...employeePayConfigs };
      delete remainingConfigs[employee.id];
      setEmployeePayConfigs(remainingConfigs);
      saveLocalPayrollState(payrollDefaults, remainingConfigs);
      deleteDoc(doc(db, "payrollSettings", `employee_${employee.id}`)).catch(
        () => {}
      );
      setError("");
    } catch (err) {

      console.error(err);

      setError(
        "Impossibile eliminare il dipendente."
      );
    }
  }


  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {

    return (
      <div className="loading-screen">

        <div className="volume-logo">
          VOLUME
        </div>

        <div className="spinner" />

        <p>
          Connessione...
        </p>

      </div>
    );
  }


  // ==========================================================
  // LOGIN
  // ==========================================================

  if (!user) {

    return (
      <div className="login-screen">

        <div className="login-brand">

          <h1>
            VOLUME
          </h1>

          <p>
            Orario
          </p>

        </div>

        <form
          className="login-card"
          onSubmit={handleLogin}
        >

          <label className="login-field" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              type="email"
              placeholder="nome@esempio.it"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value
                )
              }
              autoComplete="email"
              required
            />
          </label>

          <label className="login-field" htmlFor="login-password">
            <span>Password</span>
            <span className="password-input-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="La tua password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-eye-button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Nascondi password" : "Mostra password"}
                aria-pressed={showPassword}
                title={showPassword ? "Nascondi password" : "Mostra password"}
              >
                {showPassword ? (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.49" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </span>
          </label>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          {loginNotice && (
            <div className="success-message" role="status">
              {loginNotice}
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={
              signingIn ||
              !email.trim() ||
              !password
            }
          >
            {signingIn
              ? "Accesso in corso..."
              : "Accedi"}
          </button>

          <button
            type="button"
            className="forgot-password"
            onClick={handleForgotPassword}
            disabled={sendingReset}
          >
            {sendingReset
              ? "Invio in corso..."
              : "Password dimenticata?"}
          </button>

        </form>

        <p className="private-text">
          Orario privato dei dipendenti
        </p>

      </div>
    );
  }


  if (!profile) {
    return (
      <div className="login-screen">
        <div className="login-brand">
          <h1>VOLUME</h1>
          <p>Orario</p>
        </div>

        <div className="login-card">
          <div className="error-message" role="alert">
            {error ||
              "Il tuo profilo VOLUME non è attivo. Contatta il manager per verificare l’accesso."}
          </div>

          <button
            type="button"
            className="login-submit"
            onClick={handleSignOut}
          >
            Esci
          </button>
        </div>
      </div>
    );
  }

  const isManager =
    profile?.role === "manager";

  const currentEmployeeId =
    employees.find((employee) => employee.authUID === user.uid)?.id || null;


  // ==========================================================
  // MAIN APP
  // ==========================================================

  return (
    <div className="app-shell">

      {/* TOP BAR */}

      <header className="top-bar">

        <div className="brand">

          <strong>
            VOLUME
          </strong>

          <span>
            Orario
          </span>

        </div>

        <div className="user-area">
          <button
            className={pushGranted ? "push-button-active" : undefined}
            onClick={enablePushNotifications}
          >
            {pushGranted ? "🔔 Notifiche attive" : "🔔 Attiva notifiche"}
          </button>

          <span>
            {profile?.name ||
              user.email}
          </span>

          <span
            className={
              isManager
                ? "role manager"
                : "role"
            }
          >
            {isManager
              ? "MANAGER"
              : "DIPENDENTE"}
          </span>

          <button
            onClick={handleSignOut}
          >
            Esci
          </button>

        </div>

      </header>

      {error && (
        <div className="error-message app-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            aria-label="Chiudi messaggio"
            onClick={() => setError("")}
          >
            ×
          </button>
        </div>
      )}

      {appNotice && (
        <div className="success-message app-notice" role="status">
          <span>{appNotice}</span>
          <button
            type="button"
            aria-label="Chiudi messaggio"
            onClick={() => setAppNotice("")}
          >
            ×
          </button>
        </div>
      )}

      {/* NAVIGATION */}

      <nav className="main-navigation">

        <button
          className={
            activeTab === "timetable"
              ? "nav-button active"
              : "nav-button"
          }
          onClick={() =>
            setActiveTab(
              "timetable"
            )
          }
        >
          📅 Turni
        </button>

        <button
          className={
            activeTab === "employees"
              ? "nav-button active"
              : "nav-button"
          }
          onClick={() =>
            setActiveTab(
              "employees"
            )
          }
        >
          👥 Dipendenti
        </button>

        <button
          className={
            activeTab === "hours"
              ? "nav-button active"
              : "nav-button"
          }
          onClick={() =>
            setActiveTab("hours")
          }
        >
          ⏱ Ore
        </button>

        <button
          className={
            activeTab === "requests"
              ? "nav-button active"
              : "nav-button"
          }
          onClick={() =>
            setActiveTab(
              "requests"
            )
          }
        >
          🔄 Richieste
        </button>
        <button
  className={
    activeTab === "notifications"
      ? "nav-button active"
      : "nav-button"
  }
  onClick={() =>
    setActiveTab(
      "notifications"
    )
  }
>
  🔔 Notifiche
</button>

{isManager && (
  <button
    className={
      activeTab === "payroll"
        ? "nav-button active"
        : "nav-button"
    }
    onClick={() =>
      setActiveTab(
        "payroll"
      )
    }
  >
    💶 Stipendi
  </button>
)}

{isManager && (
  <button
    className={
      activeTab === "shiftPresets"
        ? "nav-button active"
        : "nav-button"
    }
    onClick={() =>
      setActiveTab(
        "shiftPresets"
      )
    }
  >
    ⚙️ Turni predefiniti
  </button>
)}

      </nav>


      {/* CONTENT */}

      <ErrorBoundary key={activeTab}>
      {activeTab === "timetable" && (

        <TimetableView
          employees={employees}
          shifts={shifts}
          isManager={isManager}
          currentEmployeeId={currentEmployeeId}
          openAddShift={openAddShift}
          openEditShift={openEditShift}
          onNotice={setAppNotice}
          onError={setError}
        />

      )}


      {activeTab === "employees" && (

        <EmployeesView
          employees={employees}
          shifts={shifts}
          isManager={isManager}
          showAddEmployee={
            showAddEmployee
          }
          setShowAddEmployee={
            setShowAddEmployee
          }
          newEmployeeName={
            newEmployeeName
          }
          setNewEmployeeName={
            setNewEmployeeName
          }
          newEmployeeEmail={
  newEmployeeEmail
}
setNewEmployeeEmail={
  setNewEmployeeEmail
}
          newEmployeePayType={newEmployeePayType}
          setNewEmployeePayType={setNewEmployeePayType}
          newEmployeeHourlyRate={newEmployeeHourlyRate}
          setNewEmployeeHourlyRate={setNewEmployeeHourlyRate}
          addEmployee={
            addEmployee
          }
          addingEmployee={addingEmployee}
          deleteEmployee={
            deleteEmployee
          }
        />

      )}


      {activeTab === "hours" && (

        <HoursView
          month={month}
          setMonth={setMonth}
          employees={employees}
          shifts={shifts}
        />

      )}


      {activeTab === "requests" && (

 <RequestsView
  isManager={isManager}
  profile={profile}
  user={user}
  requests={requests}
  employees={employees}
  shifts={shifts}
    onCreateDayOff={
      createDayOffRequest
    }
    onApprove={
      approveRequest
    }
    onReject={
      rejectRequest
    }
  />

)}

{activeTab === "payroll" && isManager && (
  <PayrollView
    month={month}
    setMonth={setMonth}
    employees={employees}
    shifts={shifts}
    payrollDefaults={payrollDefaults}
    employeePayConfigs={employeePayConfigs}
    payrollSyncWarning={payrollSyncWarning}
    onSaveDefaults={savePayrollDefaults}
    onSaveEmployeeRate={saveEmployeePayConfig}
    onQueuePayrollEmail={queuePayrollEmail}
  />
)}

{activeTab === "shiftPresets" && isManager && (
  <ShiftPresetsView
    shiftPresets={shiftPresets}
    onAddPreset={addPreset}
    onUpdatePreset={updatePreset}
    onDeletePreset={deletePreset}
  />
)}


{activeTab === "notifications" && (

  <NotificationsView
    notifications={notifications}
  />

)}


</ErrorBoundary>

{/* SHIFT EDITOR */}

{showEditor && (
  <ShiftEditor
    shift={selectedShift}
    date={editorDate}
    defaultDepartment={editorDepartment}
    employees={employees}
    shiftPresets={shiftPresets}
    onClose={() => {
      setShowEditor(false);
      setSelectedShift(null);
    }}
    onSave={saveShift}
    onDelete={deleteShift}
  />
)}

    </div>
  );
}
// ============================================================

export default App;
