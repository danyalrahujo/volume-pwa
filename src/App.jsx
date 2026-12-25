import "./App.css";
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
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

import React, { useEffect, useMemo, useRef, useState } from "react";
import { auth, db, firebaseConfig, messagingPromise } from "./firebase";
import { deleteApp, initializeApp } from "firebase/app";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import TimetableView from "./components/TimetableView.jsx";
import NextShiftCard from "./components/NextShiftCard.jsx";
import EmployeesView from "./components/EmployeesView.jsx";
import HoursView from "./components/HoursView.jsx";
import RequestsView from "./components/RequestsView.jsx";
import ShiftPresetsView from "./components/ShiftPresets.jsx";
import NotificationsView from "./components/NotificationsView.jsx";
import PayrollView from "./components/PayrollView.jsx";
import MyEarningsView from "./components/MyEarningsView.jsx";
import PermissionsView from "./components/PermissionsView.jsx";
import AddUserModal from "./components/AddUserModal.jsx";
import ShiftEditor from "./components/ShiftEditor.jsx";
import LanguageToggle from "./components/LanguageToggle.jsx";
import { useLanguage } from "./lib/useLanguage.js";
import {
  DEFAULT_MANAGER_PERMISSIONS,
  ROLES,
  defaultIncludeInTimetableForRole,
  getAllowedTabs,
  getDefaultTabForCapabilities,
  getEffectiveRole,
  getUserCapabilities,
  isLegacyManagerProfile,
  normalizeManagerPermissions
} from "./lib/rbac.js";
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
import {
  isShiftUpcoming,
  normalizeShiftForWrite,
  validateDayOffApproval,
  validateShiftChangeProposal,
  validateShiftSwapProposal
} from "./lib/shiftRequests.js";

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

function mapRequestDoc(document) {
  const data = document.data();
  return {
    id: document.id,
    employeeID: data.employeeID,
    type: data.type || "Day Off",
    shiftID: data.shiftID || null,
    requestedDate: data.requestedDate?.toDate() || null,
    originalStart: data.originalStart ?? null,
    originalEnd: data.originalEnd ?? null,
    originalDepartment: data.originalDepartment || null,
    proposedStart: data.proposedStart ?? null,
    proposedEnd: data.proposedEnd ?? null,
    replacementEmployeeID: data.replacementEmployeeID || null,
    replacementShiftID: data.replacementShiftID || null,
    replacementDate: data.replacementDate?.toDate() || null,
    replacementStart: data.replacementStart ?? null,
    replacementEnd: data.replacementEnd ?? null,
    replacementDepartment: data.replacementDepartment || null,
    reason: data.reason || "",
    status: data.status || "pending",
    createdAt: data.createdAt?.toDate() || new Date(),
    reviewedAt: data.reviewedAt?.toDate() || null,
    managerComment: data.managerComment || ""
  };
}

function parseLiveShiftDoc(snapshot) {
  if (!snapshot?.exists()) {
    return null;
  }
  const data = snapshot.data();
  return {
    id: snapshot.id,
    employeeID: data.employeeID,
    date: data.date?.toDate() || new Date(),
    start: Number(data.start ?? 780),
    end: Number(data.end ?? 1320),
    department: data.department || "Bar",
    departments:
      Array.isArray(data.departments) && data.departments.length > 0
        ? data.departments
        : [data.department || "Bar"]
  };
}

function requestValidationMessage(code, t) {
  switch (code) {
    case "shift_not_found":
      return t("requests.errorShiftNotFound");
    case "shift_started_or_past":
      return t("requests.errorShiftStartedOrPast");
    case "proposed_time_past":
      return t("requests.errorProposedTimePast");
    case "no_change":
      return t("requests.errorNoChange");
    case "too_long":
      return t("requests.errorChangeTooLong");
    case "overlap":
      return t("requests.errorChangeOverlap");
    case "ownership_changed":
      return t("requests.errorOwnershipChanged");
    case "swap_not_found":
      return t("requests.errorSwapNotFound");
    case "swap_same_employee":
      return t("requests.errorSwapSameEmployee");
    case "swap_overlap":
      return t("requests.errorSwapOverlap");
    case "invalid_time":
    default:
      return t("requests.errorChangeMissing");
  }
}

function roleBadgeLabel(role, t) {
  switch (role) {
    case ROLES.ADMIN:
      return t("common.admin");
    case ROLES.MANAGER:
      return t("common.manager");
    case ROLES.ACCOUNTANT:
      return t("common.accountant");
    default:
      return t("common.employee");
  }
}

function roleDisplayName(role, t) {
  switch (role) {
    case ROLES.ADMIN:
      return t("common.roleAdmin");
    case ROLES.MANAGER:
      return t("common.roleManager");
    case ROLES.ACCOUNTANT:
      return t("common.roleAccountant");
    default:
      return t("common.roleEmployee");
  }
}


// ============================================================
// APP
// ============================================================

function App() {
  const { lang, t } = useLanguage();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

const [employees, setEmployees] = useState([]);
const [usersList, setUsersList] = useState([]);
const [shifts, setShifts] = useState([]);
const [shiftPresets, setShiftPresets] = useState([]);
const [requests, setRequests] = useState([]);
const [notifications, setNotifications] =
  useState([]);

  const capabilities = useMemo(
    () => getUserCapabilities(profile),
    [profile]
  );

  const visibleUsersList = useMemo(
    () =>
      capabilities.isAdmin || capabilities.canManageEmployees
        ? usersList
        : [],
    [capabilities.isAdmin, capabilities.canManageEmployees, usersList]
  );

  const usersByUid = useMemo(() => {
    const map = {};
    visibleUsersList.forEach((item) => {
      map[item.uid] = item;
    });
    return map;
  }, [visibleUsersList]);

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
    useState(null);
  const employeeLinkAttemptRef = useRef("");
  const legacyUpgradeAttemptRef = useRef("");
  const pushClaimAttemptRef = useRef("");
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
  const [newUserRole, setNewUserRole] = useState(ROLES.EMPLOYEE);
  const [newManagerPermissions, setNewManagerPermissions] = useState(() => ({
    ...DEFAULT_MANAGER_PERMISSIONS
  }));
  const [newUserIncludeInTimetable, setNewUserIncludeInTimetable] =
    useState(true);
  const [newEmployeePayType, setNewEmployeePayType] = useState("shift");
  const [newEmployeeHourlyRate, setNewEmployeeHourlyRate] = useState("");
  const [addingEmployee, setAddingEmployee] = useState(false);
  const [appNotice, setAppNotice] = useState("");

  function openAddUserModal(initialRole = ROLES.EMPLOYEE) {
    const targetRole = capabilities.isAdmin ? initialRole : ROLES.EMPLOYEE;
    setNewEmployeeName("");
    setNewEmployeeEmail("");
    setNewUserRole(targetRole);
    setNewManagerPermissions({ ...DEFAULT_MANAGER_PERMISSIONS });
    setNewUserIncludeInTimetable(defaultIncludeInTimetableForRole(targetRole));
    setNewEmployeePayType("shift");
    setNewEmployeeHourlyRate("");
    setShowAddEmployee(true);
  }

  function closeAddUserModal() {
    setShowAddEmployee(false);
    setNewEmployeeName("");
    setNewEmployeeEmail("");
    setNewUserRole(ROLES.EMPLOYEE);
    setNewManagerPermissions({ ...DEFAULT_MANAGER_PERMISSIONS });
    setNewUserIncludeInTimetable(true);
    setNewEmployeePayType("shift");
    setNewEmployeeHourlyRate("");
  }

  const [payrollDefaults, setPayrollDefaults] = useState(
    () => loadLocalPayrollState().defaults
  );
  const [employeePayConfigs, setEmployeePayConfigs] = useState(
    () => loadLocalPayrollState().employees
  );
  const [ownPayConfig, setOwnPayConfig] = useState({});
  const [payrollSyncWarning, setPayrollSyncWarning] = useState("");
  const [pushGranted, setPushGranted] = useState(
    () =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );
  // One device has one FCM token, shared by whoever signs in on it.
  // Registering it under the current user (fresh updatedAt) claims the
  // device for them; the notification script sends personal reminders
  // only to the token's most recent owner, so a shared device does not
  // receive every previous user's reminders.
  async function getDevicePushToken() {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      return { token: null, unsupported: "device" };
    }

    const messaging = await messagingPromise;
    if (!messaging) {
      return { token: null, unsupported: "browser" };
    }

    const registration = await navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}firebase-messaging-sw.js`
    );

    const token = await getToken(messaging, {
      vapidKey: "BNubueUytLgOiGi5nKi9X7cnpv-GwgQGAHoVjTFc-O_pTrMXz7tms67L5GkzXlAbPwBfBegnDvQ6xCAzrIaHeO4",
      serviceWorkerRegistration: registration
    });

    return { token: token || null, unsupported: null };
  }

  async function registerPushToken(uid) {
    const result = await getDevicePushToken();
    if (!result.token) {
      return result;
    }

    await setDoc(
      doc(db, "users", uid, "pushTokens", encodeURIComponent(result.token)),
      {
        token: result.token,
        platform: "web",
        userAgent: navigator.userAgent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );

    return result;
  }

  async function enablePushNotifications() {
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setError(t("push.unsupportedDevice"));
        return;
      }

      const messaging = await messagingPromise;
      if (!messaging) {
        setError(t("push.unsupportedBrowser"));
        return;
      }

      const permission =
        await Notification.requestPermission();

      if (permission !== "granted") {
        setError(t("push.permissionDenied"));
        return;
      }

      const { token } = await registerPushToken(user.uid);

      if (!token) {
        setError(t("push.tokenFailed"));
        return;
      }

      setError("");
      setPushGranted(true);
      setAppNotice("Notifiche attivate su questo dispositivo.");
    } catch (error) {
      console.error(
        "Push notification setup error:",
        error
      );
      setError(t("push.setupFailed"));
    }
  }

  // Silently claim this device for the signed-in user when notification
  // permission was already granted (e.g. enabled under a previous
  // account on the same browser). Runs once per sign-in; failures are
  // ignored so they never block using the app.
  useEffect(() => {
    if (
      !user ||
      !profile ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted" ||
      pushClaimAttemptRef.current === user.uid
    ) {
      return;
    }
    pushClaimAttemptRef.current = user.uid;

    registerPushToken(user.uid)
      .then(({ token }) => {
        if (token) {
          setPushGranted(true);
        }
      })
      .catch((err) => {
        console.warn("Push token claim skipped:", err);
      });
    // registerPushToken is recreated each render; the ref guard makes
    // this run once per uid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile]);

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
          setUsersList([]);
          setShifts([]);
          setShiftPresets([]);
          setRequests([]);
          setNotifications([]);
          setActiveTab(null);
          legacyUpgradeAttemptRef.current = "";
          pushClaimAttemptRef.current = "";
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


  // Automatically promote legacy manager profiles (created before RBAC with
  // no `permissions` map) to explicit `role: "admin"` once on sign-in.
  useEffect(() => {
    if (!user || !profile || !isLegacyManagerProfile(profile)) {
      return;
    }
    if (legacyUpgradeAttemptRef.current === user.uid) {
      return;
    }
    legacyUpgradeAttemptRef.current = user.uid;

    updateDoc(doc(db, "users", user.uid), {
      role: ROLES.ADMIN,
      updatedAt: serverTimestamp()
    }).catch((err) => {
      console.warn("Legacy manager to admin upgrade skipped:", err);
    });
  }, [user, profile]);

  // ==========================================================
  // USERS (ADMIN & EMPLOYEE MANAGERS)
  // ==========================================================

  useEffect(() => {
    if (!user || !profile || (!capabilities.isAdmin && !capabilities.canManageEmployees)) {
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const loaded = snapshot.docs.map((document) => {
          const data = document.data();
          return {
            uid: document.id,
            name: data.name || "",
            email: data.email || "",
            role: data.role || ROLES.EMPLOYEE,
            permissions: data.permissions
          };
        });
        setUsersList(loaded);
      },
      (err) => {
        console.warn("Users directory listener error:", err);
      }
    );

    return () => unsubscribe();
  }, [user, profile, capabilities.isAdmin, capabilities.canManageEmployees]);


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


  // Link a signed-in user to their timetable record by email, once.
  // Firestore Rules only allow this single-field self-link update.
  useEffect(() => {
    if (!user || !profile || capabilities.isAdmin || capabilities.isAccountant) {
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
  }, [user, profile, employees, capabilities.isAdmin, capabilities.isAccountant]);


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

  if (capabilities.canManageRequests) {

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
          setRequests(snapshot.docs.map(mapRequestDoc));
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
          const loaded = snapshot.docs
            .map(mapRequestDoc)
            .sort((a, b) => b.createdAt - a.createdAt);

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

}, [user, profile, capabilities.canManageRequests]);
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


  const currentEmployee = useMemo(() => {
    if (!user) {
      return null;
    }
    const byUid = employees.find((item) => item.authUID === user.uid);
    if (byUid) {
      return byUid;
    }
    const cleanEmail = user.email?.trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = employees.find(
        (item) => item.email?.trim().toLowerCase() === cleanEmail
      );
      if (byEmail) {
        return byEmail;
      }
    }
    const cleanName = profile?.name?.trim().toLowerCase();
    if (cleanName) {
      const nameMatches = employees.filter(
        (item) => item.name?.trim().toLowerCase() === cleanName
      );
      if (nameMatches.length === 1) {
        return nameMatches[0];
      }
    }
    return null;
  }, [user, profile, employees]);


  // ==========================================================
  // PAYROLL SETTINGS
  // Admins, accountants, and managers with payroll access read all
  // employee rate settings; everyone else only reads default shift rates
  // + their own rate doc (enforced by Firestore rules).
  // ==========================================================

  useEffect(() => {
    if (!user || !profile) {
      return;
    }

    if (capabilities.canViewPayroll) {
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
    }

    const unsubDefaults = onSnapshot(
      doc(db, "payrollSettings", "defaults"),
      (snapshot) => {
        if (snapshot.exists()) {
          setPayrollDefaults(normalizePayrollDefaults(snapshot.data()));
        } else {
          setPayrollDefaults(DEFAULT_PAYROLL_SETTINGS);
        }
      },
      () => {
        setPayrollDefaults(DEFAULT_PAYROLL_SETTINGS);
      }
    );

    let unsubOwn = null;
    if (currentEmployee?.id) {
      unsubOwn = onSnapshot(
        doc(db, "payrollSettings", `employee_${currentEmployee.id}`),
        (snapshot) => {
          if (snapshot.exists()) {
            setOwnPayConfig(normalizeEmployeePayConfig(snapshot.data()));
          } else {
            setOwnPayConfig({});
          }
        },
        () => {
          setOwnPayConfig({});
        }
      );
    }

    return () => {
      unsubDefaults();
      if (unsubOwn) {
        unsubOwn();
      }
    };
  }, [user, profile, capabilities.canViewPayroll, currentEmployee?.id]);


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

        setError(t("login.errorInvalidCredential"));

      } else if (
        err.code ===
        "auth/invalid-email"
      ) {

        setError(t("login.errorInvalidEmail"));

      } else {

        setError(t("login.errorGeneric"));
      }

    } finally {

      setSigningIn(false);
    }
  }


  async function handleForgotPassword() {
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setLoginNotice("");
      setError(t("login.resetMissingEmail"));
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
      setLoginNotice(t("login.resetSent"));
    }
  }


  // ==========================================================
  // SIGN OUT
  // ==========================================================

  async function handleSignOut() {

    try {
      // Best-effort: remove this device's token from the current user
      // so the next person on this browser does not receive their
      // personal reminders. Never block sign-out on it.
      if (
        user &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        try {
          const { token } = await Promise.race([
            getDevicePushToken(),
            new Promise((resolve) =>
              setTimeout(() => resolve({ token: null }), 3000)
            )
          ]);
          if (token) {
            await deleteDoc(
              doc(
                db,
                "users",
                user.uid,
                "pushTokens",
                encodeURIComponent(token)
              )
            );
          }
        } catch (err) {
          console.warn("Push token removal on sign-out skipped:", err);
        }
      }

      await signOut(auth);

      setActiveTab(null);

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
  if (!capabilities.canManageCalendar) {
    setError(t("shiftEditor.errorManagerOnly"));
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
    setError(t("shiftEditor.errorInvalid"));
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
    setError(t("shiftEditor.errorNoDate"));
    return;
  }

  if (durationMinutes(startMinutes, endMinutes) > 16 * 60) {
    setError(t("shiftEditor.errorTooLong"));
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
    setError(t("shiftEditor.errorOverlap"));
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
    setError(t("shiftEditor.errorSave"));
  }
}

  // ==========================================================
  // DELETE SHIFT
  // ==========================================================

  async function deleteShift(shift) {
    if (!capabilities.canManageCalendar) {
      setError(t("shiftEditor.errorManagerOnly"));
      return;
    }

    const confirmed =
      window.confirm(t("shiftEditor.deleteConfirm"));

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

      setError(t("shiftEditor.errorDelete"));
    }
  }


    // ==========================================================
  // SHIFT PRESETS
  // ==========================================================

  async function addPreset(preset) {
    if (!capabilities.canManageCalendar) {
      setError(t("shiftEditor.errorManagerOnly"));
      return;
    }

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
    if (!capabilities.canManageCalendar) {
      setError(t("shiftEditor.errorManagerOnly"));
      return;
    }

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
    if (!capabilities.canManageCalendar) {
      setError(t("shiftEditor.errorManagerOnly"));
      return;
    }

    const confirmed =
      window.confirm(t("presets.deleteConfirm"));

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

      setError(t("presets.errorDelete"));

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

  const now = new Date();
  let replacementShift = null;

  if (!isShiftUpcoming(shift, now)) {
    const message = t("requests.errorShiftStartedOrPast");
    setError(message);
    throw new Error(message);
  }

  if (requestType === "Shift Change") {
    const check = validateShiftChangeProposal({
      shift,
      proposedStart: newStart,
      proposedEnd: newEnd,
      allShifts: shifts,
      now
    });
    if (!check.ok) {
      const message = requestValidationMessage(check.code, t);
      setError(message);
      throw new Error(message);
    }
  } else if (requestType === "Shift Swap") {
    replacementShift = shifts.find((item) => item.id === swapShiftID) || null;
    const check = validateShiftSwapProposal({
      requestedShift: shift,
      replacementShift,
      requesterEmployeeId: shift.employeeID,
      replacementEmployeeId: swapEmployeeID,
      allShifts: shifts,
      now
    });
    if (!check.ok) {
      const message = requestValidationMessage(check.code, t);
      setError(message);
      throw new Error(message);
    }
  }

  try {
    // Prevent duplicate pending requests
    const existingRequestsSnapshot = await getDocs(
      query(
        collection(db, "requests"),
        where("employeeID", "==", user.uid),
        where("status", "==", "pending")
      )
    );

    const duplicateRequest = existingRequestsSnapshot.docs.some((document) => {
      const data = document.data();

      if (data.shiftID === shift.id && data.type === requestType) {
        if (requestType === "Shift Swap") {
          return (
            data.replacementEmployeeID === swapEmployeeID &&
            data.replacementShiftID === swapShiftID
          );
        }
        return true;
      }

      return false;
    });

    if (duplicateRequest) {
      setError(t("requests.errorDuplicate"));
      throw new Error(t("requests.errorDuplicate"));
    }

    const requestID = crypto.randomUUID();
    const cleanProposedStart =
      requestType === "Shift Change" ? Math.round(Number(newStart)) : shift.start;
    const cleanProposedEnd =
      requestType === "Shift Change" ? Math.round(Number(newEnd)) : shift.end;

    await setDoc(doc(db, "requests", requestID), {
      employeeID: user.uid,
      type: requestType,
      shiftID: shift.id,
      requestedDate: Timestamp.fromDate(startOfDay(shift.date)),
      originalStart: shift.start,
      originalEnd: shift.end,
      originalDepartment: shift.department || "Bar",
      proposedStart: cleanProposedStart,
      proposedEnd: cleanProposedEnd,
      reason: reason.trim(),
      replacementEmployeeID:
        requestType === "Shift Swap" ? swapEmployeeID : null,
      replacementShiftID: requestType === "Shift Swap" ? swapShiftID : null,
      replacementDate:
        requestType === "Shift Swap" && replacementShift
          ? Timestamp.fromDate(startOfDay(replacementShift.date))
          : null,
      replacementStart:
        requestType === "Shift Swap" && replacementShift
          ? replacementShift.start
          : null,
      replacementEnd:
        requestType === "Shift Swap" && replacementShift
          ? replacementShift.end
          : null,
      replacementDepartment:
        requestType === "Shift Swap" && replacementShift
          ? replacementShift.department || "Bar"
          : null,
      status: "pending",
      createdAt: serverTimestamp()
    });
    setError("");
  } catch (err) {
    console.error("Errore di richiesta di creazione:", err);
    setError(err?.message || t("requests.errorCreate"));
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
  if (!capabilities.canManageRequests || request.status !== "pending") {
    return;
  }

  try {
    const now = new Date();
    const userProfileSnapshot = await getDoc(
      doc(db, "users", request.employeeID)
    );
    const requesterProfile = userProfileSnapshot.data() || {};
    const requesterEmail = requesterProfile.email?.trim().toLowerCase();
    const requesterName = requesterProfile.name?.trim().toLowerCase();

    let timetableEmployee =
      employees.find((employee) => employee.authUID === request.employeeID) ||
      employees.find((employee) => employee.id === request.employeeID);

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
      throw new Error(t("requests.errorEmployeeNotFound"));
    }

    const batch = writeBatch(db);
    const snapshotMetadata = {};

    if (request.type === "Day Off") {
      if (request.shiftID) {
        const liveSnap = await getDoc(doc(db, "shifts", request.shiftID));
        const liveShift = parseLiveShiftDoc(liveSnap);
        const check = validateDayOffApproval({
          shift: liveShift,
          requesterEmployeeId: timetableEmployee.id,
          now
        });
        if (!check.ok) {
          throw new Error(requestValidationMessage(check.code, t));
        }

        if (request.originalStart === null) {
          snapshotMetadata.originalStart = liveShift.start;
          snapshotMetadata.originalEnd = liveShift.end;
          snapshotMetadata.originalDepartment = liveShift.department;
        }
        batch.delete(doc(db, "shifts", liveShift.id));
      } else if (request.requestedDate) {
        const matchingShifts = shifts.filter(
          (shift) =>
            shift.employeeID === timetableEmployee.id &&
            sameDay(shift.date, request.requestedDate)
        );
        if (matchingShifts.length === 0) {
          throw new Error(t("requests.errorShiftNotFound"));
        }
        const upcomingMatches = matchingShifts.filter((shift) =>
          isShiftUpcoming(shift, now)
        );
        if (upcomingMatches.length === 0) {
          throw new Error(t("requests.errorShiftStartedOrPast"));
        }
        upcomingMatches.forEach((shift) =>
          batch.delete(doc(db, "shifts", shift.id))
        );
      } else {
        throw new Error(t("requests.errorShiftNotFound"));
      }
    } else if (request.type === "Shift Change") {
      if (
        !request.shiftID ||
        request.proposedStart === null ||
        request.proposedEnd === null
      ) {
        throw new Error(t("requests.errorChangeMissing"));
      }

      const liveSnap = await getDoc(doc(db, "shifts", request.shiftID));
      const liveShift = parseLiveShiftDoc(liveSnap);
      const check = validateShiftChangeProposal({
        shift: liveShift,
        requesterEmployeeId: timetableEmployee.id,
        proposedStart: request.proposedStart,
        proposedEnd: request.proposedEnd,
        allShifts: shifts,
        now
      });
      if (!check.ok) {
        throw new Error(requestValidationMessage(check.code, t));
      }

      if (request.originalStart === null) {
        snapshotMetadata.originalStart = liveShift.start;
        snapshotMetadata.originalEnd = liveShift.end;
        snapshotMetadata.originalDepartment = liveShift.department;
      }

      const normalized = normalizeShiftForWrite(liveShift, {
        start: check.start,
        end: check.end
      });
      batch.update(doc(db, "shifts", liveShift.id), {
        employeeID: normalized.employeeID,
        date: Timestamp.fromDate(normalized.date),
        start: normalized.start,
        end: normalized.end,
        department: normalized.department,
        departments: normalized.departments,
        updatedAt: serverTimestamp()
      });
    } else if (request.type === "Shift Swap") {
      if (!request.shiftID || !request.replacementShiftID) {
        throw new Error(t("requests.errorSwapMissing"));
      }

      const [requestedSnap, replacementSnap] = await Promise.all([
        getDoc(doc(db, "shifts", request.shiftID)),
        getDoc(doc(db, "shifts", request.replacementShiftID))
      ]);
      const requestedShift = parseLiveShiftDoc(requestedSnap);
      const replacementShift = parseLiveShiftDoc(replacementSnap);

      const check = validateShiftSwapProposal({
        requestedShift,
        replacementShift,
        requesterEmployeeId: timetableEmployee.id,
        replacementEmployeeId: request.replacementEmployeeID,
        allShifts: shifts,
        now
      });
      if (!check.ok) {
        throw new Error(requestValidationMessage(check.code, t));
      }

      if (request.originalStart === null) {
        snapshotMetadata.originalStart = requestedShift.start;
        snapshotMetadata.originalEnd = requestedShift.end;
        snapshotMetadata.originalDepartment = requestedShift.department;
      }
      if (request.replacementStart === null) {
        snapshotMetadata.replacementDate = Timestamp.fromDate(
          startOfDay(replacementShift.date)
        );
        snapshotMetadata.replacementStart = replacementShift.start;
        snapshotMetadata.replacementEnd = replacementShift.end;
        snapshotMetadata.replacementDepartment = replacementShift.department;
      }

      const updatedRequested = normalizeShiftForWrite(requestedShift, {
        employeeID: replacementShift.employeeID
      });
      const updatedReplacement = normalizeShiftForWrite(replacementShift, {
        employeeID: requestedShift.employeeID
      });

      batch.update(doc(db, "shifts", requestedShift.id), {
        employeeID: updatedRequested.employeeID,
        date: Timestamp.fromDate(updatedRequested.date),
        start: updatedRequested.start,
        end: updatedRequested.end,
        department: updatedRequested.department,
        departments: updatedRequested.departments,
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, "shifts", replacementShift.id), {
        employeeID: updatedReplacement.employeeID,
        date: Timestamp.fromDate(updatedReplacement.date),
        start: updatedReplacement.start,
        end: updatedReplacement.end,
        department: updatedReplacement.department,
        departments: updatedReplacement.departments,
        updatedAt: serverTimestamp()
      });
    } else {
      throw new Error(
        t("requests.errorUnsupportedType", { type: request.type })
      );
    }

    const cleanComment = managerComment.trim();
    const updateData = {
      ...snapshotMetadata,
      status: "approvato",
      reviewedAt: serverTimestamp()
    };
    if (cleanComment) {
      updateData.managerComment = cleanComment;
    }
    batch.update(doc(db, "requests", request.id), updateData);

    // Shift changes and the approval itself succeed or fail together atomically.
    await batch.commit();
    setError("");
    setAppNotice(t("requests.approvedNotice"));
  } catch (err) {
    console.error("Approve request error:", err);
    setError(err.message || t("requests.errorApprove"));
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

  if (!capabilities.canManageRequests) {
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
    setError("");
    setAppNotice(t("requests.rejectedNotice"));

  } catch (err) {

    console.error(
      "Reject request error:",
      err
    );

    setError(t("requests.errorReject"));

    throw err;
  }
}


  // ==========================================================
  // PAYROLL SETTINGS & EMAIL QUEUE (ADMIN / ACCOUNTANT / HANDLE PAYROLL)
  // ==========================================================

  async function savePayrollDefaults(nextDefaults) {
    if (!capabilities.canHandlePayroll) {
      setError(t("payroll.errorNoHandlePermission"));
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

  async function saveEmployeePayConfig(
    employeeId,
    nextConfig,
    authUIDOverride = undefined
  ) {
    if (!capabilities.canHandlePayroll || !employeeId) {
      return;
    }
    const normalized = normalizeEmployeePayConfig(nextConfig);
    const updatedMap = {
      ...employeePayConfigs,
      [employeeId]: normalized
    };
    setEmployeePayConfigs(updatedMap);
    saveLocalPayrollState(payrollDefaults, updatedMap);

    const matchedEmployee = employees.find((item) => item.id === employeeId);
    const targetAuthUID =
      authUIDOverride !== undefined
        ? authUIDOverride
        : matchedEmployee?.authUID || null;

    try {
      await setDoc(
        doc(db, "payrollSettings", `employee_${employeeId}`),
        {
          employeeId,
          authUID: targetAuthUID,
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
    if (!capabilities.canHandlePayroll) {
      throw new Error(t("payroll.errorNoHandlePermission"));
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
  // ADMIN ROLE & PRIVILEGE MANAGEMENT
  // ==========================================================

  async function updateUserRole(targetUser, nextRole) {
    if (!capabilities.isAdmin || !targetUser?.uid) {
      return;
    }
    if (targetUser.uid === user.uid) {
      setError(t("permissions.selfAdminLocked"));
      return;
    }

    try {
      const payload = {
        role: nextRole,
        updatedAt: serverTimestamp()
      };
      if (nextRole === ROLES.MANAGER) {
        payload.permissions = normalizeManagerPermissions(
          targetUser.permissions ?? DEFAULT_MANAGER_PERMISSIONS
        );
      } else {
        payload.permissions = deleteField();
      }

      await updateDoc(doc(db, "users", targetUser.uid), payload);
      setError("");
      setAppNotice(
        t("permissions.roleUpdatedNotice", {
          name: targetUser.name || targetUser.email,
          role: roleDisplayName(nextRole, t)
        })
      );
    } catch (err) {
      console.error("Update user role error:", err);
      setError(t("permissions.errorUpdate"));
    }
  }

  async function updateManagerPermissions(managerUser, nextPermissions) {
    if (!capabilities.isAdmin || !managerUser?.uid) {
      return;
    }

    try {
      const normalized = normalizeManagerPermissions(nextPermissions);
      await updateDoc(doc(db, "users", managerUser.uid), {
        role: ROLES.MANAGER,
        permissions: normalized,
        updatedAt: serverTimestamp()
      });
      setError("");
      setAppNotice(
        t("permissions.updatedNotice", {
          name: managerUser.name || managerUser.email
        })
      );
    } catch (err) {
      console.error("Update manager permissions error:", err);
      setError(t("permissions.errorUpdate"));
    }
  }


  // ==========================================================
  // ADD USER / EMPLOYEE
  // ==========================================================

  async function addEmployee() {
    if (addingEmployee) {
      return;
    }
    if (!capabilities.canManageEmployees && !capabilities.isAdmin) {
      setError(t("employees.errorManagerOnly"));
      return;
    }

    const cleanName = newEmployeeName.trim();
    const cleanEmail = newEmployeeEmail.trim().toLowerCase();
    const cleanHourlyRate = Number(newEmployeeHourlyRate);
    const targetRole = capabilities.isAdmin ? newUserRole : ROLES.EMPLOYEE;
    const shouldCreateTimetableRecord =
      targetRole === ROLES.EMPLOYEE || newUserIncludeInTimetable;
    const shouldSaveHourlyRate =
      shouldCreateTimetableRecord &&
      capabilities.canHandlePayroll &&
      newEmployeePayType === "hourly";

    if (!cleanName || !cleanEmail) {
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      setError(t("login.errorInvalidEmail"));
      return;
    }
    if (
      shouldSaveHourlyRate &&
      (!Number.isFinite(cleanHourlyRate) || cleanHourlyRate <= 0)
    ) {
      setError("Inserisci una paga oraria valida maggiore di 0.");
      return;
    }

    const existingEmployee = employees.find(
      (employee) =>
        employee.email?.trim().toLowerCase() === cleanEmail
    );
    const existingUser = visibleUsersList.find(
      (account) => account.email?.trim().toLowerCase() === cleanEmail
    );
    if (existingEmployee?.authUID || existingUser) {
      setError(t("employees.errorAlreadyExists"));
      return;
    }

    setAddingEmployee(true);
    setError("");
    setAppNotice("");

    // Create the login on a secondary Firebase app. Creating a user on the
    // main auth instance would sign the admin/manager out and sign the new
    // user in; the secondary app keeps the current session untouched.
    const provisioningApp = initializeApp(
      firebaseConfig,
      `employee-provisioning-${crypto.randomUUID()}`
    );
    const provisioningAuth = getAuth(provisioningApp);
    let createdUser = null;
    let recordsCreated = false;

    try {
      // Do not persist the new user session on this device.
      await setPersistence(provisioningAuth, inMemoryPersistence);

      const credential = await createUserWithEmailAndPassword(
        provisioningAuth,
        cleanEmail,
        generateTemporaryPassword()
      );
      createdUser = credential.user;

      const userPayload = {
        name: cleanName,
        email: cleanEmail,
        role: targetRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (targetRole === ROLES.MANAGER) {
        userPayload.permissions = normalizeManagerPermissions(
          newManagerPermissions
        );
      }

      const targetEmployeeId = existingEmployee
        ? existingEmployee.id
        : crypto.randomUUID();
      const batch = writeBatch(db);
      batch.set(doc(db, "users", createdUser.uid), userPayload);

      if (shouldCreateTimetableRecord) {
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
      }
      await batch.commit();
      recordsCreated = true;

      if (shouldSaveHourlyRate) {
        await saveEmployeePayConfig(
          targetEmployeeId,
          {
            payType: "hourly",
            hourlyRate: cleanHourlyRate,
            halfShiftPay: null,
            fullShiftPay: null,
            halfShiftMaxHours: null
          },
          createdUser.uid
        );
      }

      let emailSent = true;
      try {
        await sendPasswordResetEmail(provisioningAuth, cleanEmail);
      } catch (emailError) {
        emailSent = false;
        console.error("Set-password email error:", emailError);
      }

      closeAddUserModal();
      setAppNotice(
        emailSent
          ? t("employees.noticeCreatedEmailSent", {
              name: cleanName,
              email: cleanEmail
            })
          : t("employees.noticeCreatedNoEmail", { name: cleanName })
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
          setError(t("employees.errorRollback"));
          return;
        }
      }
      setError(provisioningErrorMessage(err, lang));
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
    if (!capabilities.canManageEmployees) {
      return;
    }

    const linkedUser = employee.authUID ? usersByUid[employee.authUID] : null;
    const linkedRole = linkedUser ? getEffectiveRole(linkedUser) : ROLES.EMPLOYEE;
    if (!capabilities.isAdmin && linkedRole !== ROLES.EMPLOYEE) {
      setError(t("employees.errorCannotDeleteElevated"));
      return;
    }

    const employeeShifts =
      shifts.filter(
        (shift) =>
          shift.employeeID ===
          employee.id
      );

    let message = t("employees.deleteConfirmBase", {
      name: employee.name
    });

    if (
      employeeShifts.length > 0
    ) {

      message += t("employees.deleteConfirmShifts", {
        count: employeeShifts.length,
        unit:
          employeeShifts.length === 1
            ? t("common.shiftSingular")
            : t("common.shiftPlural")
      });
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
      // delete an admin/manager/accountant profile through employee deletion.
      if (employee.authUID) {
        const profileRef = doc(db, "users", employee.authUID);
        const profileSnapshot = await getDoc(profileRef);
        if (
          profileSnapshot.exists() &&
          getEffectiveRole(profileSnapshot.data()) === ROLES.EMPLOYEE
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
      if (capabilities.canHandlePayroll) {
        const remainingConfigs = { ...employeePayConfigs };
        delete remainingConfigs[employee.id];
        setEmployeePayConfigs(remainingConfigs);
        saveLocalPayrollState(payrollDefaults, remainingConfigs);
        deleteDoc(doc(db, "payrollSettings", `employee_${employee.id}`)).catch(
          () => {}
        );
      }
      setError("");
    } catch (err) {

      console.error(err);

      setError(t("employees.errorDelete"));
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
          {t("common.connecting")}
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

        <LanguageToggle className="login-lang-toggle" />

        <div className="login-brand">

          <h1>
            VOLUME
          </h1>

          <p>
            {t("common.appSubtitle")}
          </p>

        </div>

        <form
          className="login-card"
          onSubmit={handleLogin}
        >

          <label className="login-field" htmlFor="login-email">
            <span>{t("login.email")}</span>
            <input
              id="login-email"
              type="email"
              placeholder={t("login.emailPlaceholder")}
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
            <span>{t("login.password")}</span>
            <span className="password-input-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder={t("login.passwordPlaceholder")}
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
                aria-label={
                  showPassword
                    ? t("login.hidePassword")
                    : t("login.showPassword")
                }
                aria-pressed={showPassword}
                title={showPassword ? t("login.hidePassword") : t("login.showPassword")}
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
              ? t("login.submitting")
              : t("login.submit")}
          </button>

          <button
            type="button"
            className="forgot-password"
            onClick={handleForgotPassword}
            disabled={sendingReset}
          >
            {sendingReset
              ? t("login.sendingReset")
              : t("login.forgotPassword")}
          </button>

        </form>

        <p className="private-text">
          {t("login.privateText")}
        </p>

      </div>
    );
  }


  if (!profile) {
    return (
      <div className="login-screen">
        <div className="login-brand">
          <h1>VOLUME</h1>
          <p>{t("common.appSubtitle")}</p>
        </div>

        <div className="login-card">
          <div className="error-message" role="alert">
            {error || t("auth.profileInactive")}
          </div>

          <button
            type="button"
            className="login-submit"
            onClick={handleSignOut}
          >
            {t("common.signOut")}
          </button>
        </div>
      </div>
    );
  }

  const currentEmployeeId = currentEmployee?.id || null;
  const allowedTabs = getAllowedTabs(capabilities, Boolean(currentEmployee));
  const visibleTab = allowedTabs.includes(activeTab)
    ? activeTab
    : getDefaultTabForCapabilities(capabilities);

  const navConfig = {
    timetable: { icon: "📅", label: t("nav.labelTimetable") },
    earnings: { icon: "💶", label: t("nav.labelEarnings") },
    employees: { icon: "👥", label: t("nav.labelEmployees") },
    hours: { icon: "⏱", label: t("nav.labelHours") },
    payroll: { icon: "💶", label: t("nav.labelPayroll") },
    requests: { icon: "🔄", label: t("nav.labelRequests") },
    notifications: { icon: "🔔", label: t("nav.labelNotifications") },
    shiftPresets: { icon: "⚙️", label: t("nav.labelPresets") },
    permissions: { icon: "🛡️", label: t("nav.labelPermissions") }
  };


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
            {t("common.appSubtitle")}
          </span>

        </div>

        <div className="user-area">
          <LanguageToggle />

          <button
            className={
              pushGranted
                ? "top-bar-push-btn push-button-active"
                : "top-bar-push-btn"
            }
            onClick={enablePushNotifications}
            title={pushGranted ? t("push.activeLabel") : t("push.enableLabel")}
          >
            <span className="btn-icon" aria-hidden="true">🔔</span>
            <span className="btn-label">
              {pushGranted ? t("push.activeLabel") : t("push.enableLabel")}
            </span>
          </button>

          <span className="user-display-name">
            {profile?.name ||
              user.email}
          </span>

          <span className={`role ${capabilities.role || ROLES.EMPLOYEE}`}>
            {roleBadgeLabel(capabilities.role, t)}
          </span>

          <button
            className="top-bar-signout-btn"
            onClick={handleSignOut}
          >
            {t("common.signOut")}
          </button>

        </div>

      </header>

      {error && (
        <div className="error-message app-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            aria-label={t("common.closeMessage")}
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
            aria-label={t("common.closeMessage")}
            onClick={() => setAppNotice("")}
          >
            ×
          </button>
        </div>
      )}

      {/* NAVIGATION (Desktop top bar / Mobile native bottom tab bar) */}

      <nav
        className={
          allowedTabs.length <= 4
            ? "main-navigation employee-nav"
            : "main-navigation manager-nav"
        }
        aria-label={t("nav.mainAria")}
      >
        {allowedTabs.map((tabId) => {
          const item = navConfig[tabId];
          if (!item) {
            return null;
          }
          return (
            <button
              key={tabId}
              className={
                visibleTab === tabId ? "nav-button active" : "nav-button"
              }
              onClick={() => setActiveTab(tabId)}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          );
        })}
      </nav>


      {/* CONTENT */}

      <ErrorBoundary key={visibleTab}>
      {visibleTab === "timetable" && (

        <>
        <NextShiftCard
          shifts={shifts}
          currentEmployeeId={currentEmployeeId}
        />

        <TimetableView
          employees={employees}
          shifts={shifts}
          isManager={capabilities.canManageCalendar}
          currentEmployeeId={currentEmployeeId}
          openAddShift={openAddShift}
          openEditShift={openEditShift}
          onNotice={setAppNotice}
          onError={setError}
        />
        </>

      )}


      {visibleTab === "earnings" && (

        <MyEarningsView
          month={month}
          setMonth={setMonth}
          employee={currentEmployee}
          shifts={shifts}
          payrollDefaults={payrollDefaults}
          employeePayConfig={ownPayConfig}
        />

      )}


      {visibleTab === "employees" && capabilities.canManageEmployees && (

        <EmployeesView
          employees={employees}
          shifts={shifts}
          usersByUid={usersByUid}
          canManageEmployees={capabilities.canManageEmployees}
          isAdmin={capabilities.isAdmin}
          onOpenAddEmployee={openAddUserModal}
          deleteEmployee={
            deleteEmployee
          }
        />

      )}


      {visibleTab === "hours" && capabilities.canViewHours && (

        <HoursView
          month={month}
          setMonth={setMonth}
          employees={employees}
          shifts={shifts}
        />

      )}


      {visibleTab === "requests" && (

 <RequestsView
  isManager={capabilities.canManageRequests}
  profile={profile}
  user={user}
  currentEmployee={currentEmployee}
  usersByUid={usersByUid}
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

{visibleTab === "payroll" && capabilities.canViewPayroll && (
  <PayrollView
    month={month}
    setMonth={setMonth}
    employees={employees}
    shifts={shifts}
    canHandlePayroll={capabilities.canHandlePayroll}
    payrollDefaults={payrollDefaults}
    employeePayConfigs={employeePayConfigs}
    payrollSyncWarning={payrollSyncWarning}
    onSaveDefaults={savePayrollDefaults}
    onSaveEmployeeRate={saveEmployeePayConfig}
    onQueuePayrollEmail={queuePayrollEmail}
  />
)}

{visibleTab === "shiftPresets" && capabilities.canManagePresets && (
  <ShiftPresetsView
    shiftPresets={shiftPresets}
    onAddPreset={addPreset}
    onUpdatePreset={updatePreset}
    onDeletePreset={deletePreset}
  />
)}

{visibleTab === "permissions" && capabilities.canManagePermissions && (
  <PermissionsView
    users={visibleUsersList}
    currentUserId={user.uid}
    onOpenAddUser={openAddUserModal}
    onUpdateUserRole={updateUserRole}
    onUpdateManagerPermissions={updateManagerPermissions}
  />
)}


{visibleTab === "notifications" && (

  <NotificationsView
    notifications={notifications}
  />

)}


</ErrorBoundary>

{/* SHIFT EDITOR */}

{showEditor && capabilities.canManageCalendar && (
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

{/* ADD USER / EMPLOYEE MODAL */}

{showAddEmployee && (capabilities.canManageEmployees || capabilities.isAdmin) && (
  <AddUserModal
    isAdmin={capabilities.isAdmin}
    canHandlePayroll={capabilities.canHandlePayroll}
    name={newEmployeeName}
    setName={setNewEmployeeName}
    email={newEmployeeEmail}
    setEmail={setNewEmployeeEmail}
    role={newUserRole}
    setRole={setNewUserRole}
    managerPermissions={newManagerPermissions}
    setManagerPermissions={setNewManagerPermissions}
    includeInTimetable={newUserIncludeInTimetable}
    setIncludeInTimetable={setNewUserIncludeInTimetable}
    payType={newEmployeePayType}
    setPayType={setNewEmployeePayType}
    hourlyRate={newEmployeeHourlyRate}
    setHourlyRate={setNewEmployeeHourlyRate}
    submitting={addingEmployee}
    onClose={closeAddUserModal}
    onSubmit={addEmployee}
  />
)}

    </div>
  );
}
// ============================================================

export default App;
