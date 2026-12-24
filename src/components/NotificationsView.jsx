

export default function NotificationsView({
  notifications
}) {

  return (
    <main className="section-content">

      <div className="section-heading">

        <div>

          <h1>
            Notifiche
          </h1>

          <p>
            Aggiornamenti da VOLUME
          </p>

        </div>

      </div>


      {notifications.length === 0 ? (

        <div className="empty-panel">

          <div className="coming-icon">
            🔔
          </div>

          <h3>
            Nessuna notifica
          </h3>

          <p>
            Sei al passo con gli aggiornamenti.
          </p>

        </div>

      ) : (

        <div className="requests-list">

          {notifications.map(
            (notification) => (

              <div
                className="request-card"
                key={notification.id}
              >

                <div className="request-main">

                  <div className="request-top">

                    <div>

                      <span className="request-type">
                        {notification.type ===
                        "timetable_published"
                          ? "Timetable"
                          : "VOLUME"}
                      </span>

                      <h3>
                        {notification.title}
                      </h3>

                    </div>

                  </div>


                  <div className="request-reason">

                    <p>
                      {notification.message}
                    </p>

                  </div>

                </div>

              </div>

            )
          )}

        </div>

      )}

    </main>
  );
}
