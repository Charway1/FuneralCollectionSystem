function DashboardCard({ title, value, icon, detail, state = "ready" }) {
    return (
        <div className="col-sm-6 col-xl-3">
            <div className="card app-card summary-card">
                <div className="card-body">

                    <div className="d-flex align-items-center">

                        <div className="flex-grow-1">

                            <p className="summary-label">
                                {title}
                            </p>

                            <h2 className="summary-value">
                                {value}
                            </h2>
                            {detail && <p className={`summary-detail summary-detail-${state}`}>{detail}</p>}

                        </div>

                        <div className="flex-shrink-0">
                            <div className="summary-icon">
                                    <i className={icon}></i>
                            </div>
                        </div>

                    </div>

                </div>

            </div>
        </div>
    );
}

export default DashboardCard;
