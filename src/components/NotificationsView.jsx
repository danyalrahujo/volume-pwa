import { useLanguage } from "../lib/useLanguage.js";

export default function NotificationsView({ notifications }) {
  const { t } = useLanguage();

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
          {notifications.map((notification) => (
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
                </div>

                <div className="request-reason">
                  <p>{notification.message}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
