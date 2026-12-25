import { useLanguage } from "../lib/useLanguage.js";

function formatNotificationDate(createdAt, locale) {
  if (!createdAt) {
    return "";
  }
  const date =
    typeof createdAt.toDate === "function"
      ? createdAt.toDate()
      : createdAt instanceof Date
        ? createdAt
        : new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function NotificationsView({ notifications }) {
  const { t, locale } = useLanguage();

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>{t("notifications.title")}</h1>
          <p>{t("notifications.subtitle")}</p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="empty-panel">
          <div className="coming-icon">🔔</div>
          <h3>{t("notifications.emptyTitle")}</h3>
          <p>{t("notifications.emptyBody")}</p>
        </div>
      ) : (
        <div className="requests-list">
          {notifications.map((notification) => {
            const timestampText = formatNotificationDate(
              notification.createdAt,
              locale
            );

            return (
              <div className="request-card" key={notification.id}>
                <div className="request-main">
                  <div className="request-top">
                    <div>
                      <span className="request-type">
                        {notification.type === "timetable_published"
                          ? t("notifications.badgeTimetable")
                          : "VOLUME"}
                      </span>

                      <h3>{notification.title}</h3>
                    </div>

                    {timestampText && (
                      <span className="notification-time">{timestampText}</span>
                    )}
                  </div>

                  <div className="request-reason">
                    <p>{notification.message}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
