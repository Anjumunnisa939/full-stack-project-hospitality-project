import { useMemo, useState } from "react";
import {
  Activity, AlarmClock, ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight,
  AudioLines, Bell, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardList, Clock3, Compass, FileHeart, FilePlus2,
  Filter, Heart, HeartPulse, Hospital, House, Languages, MapPin, Menu, MessageCircle,
  MessageSquareWarning, Mic, MoreHorizontal, Navigation, Plus, Search, ShieldCheck,
  Sparkles, Star, Stethoscope, Upload, UserRound, UsersRound, WalletCards, X,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const demoHospitals = [
  { name: "Citylight Community Hospital", kind: "Government", area: "Central district", distance: "1.8 km", rating: "4.6", reviews: 182, fee: "₹200", estimate: "₹8,000–₹12,000", color: "mint", icon: Hospital, verified: true, departments: ["Cardiology", "General medicine", "Diagnostics"], doctors: ["Dr. Asha Rao", "First available (demo)"] },
  { name: "Willow Creek Medical Centre", kind: "Private", area: "North quarter", distance: "3.2 km", rating: "4.8", reviews: 96, fee: "₹650", estimate: "₹12,000–₹18,000", color: "blue", icon: HeartPulse, verified: true, departments: ["Cardiology", "Orthopaedics", "Diagnostics"], doctors: ["Dr. Nikhil Reddy", "First available (demo)"] },
  { name: "Sunrise Teaching Hospital", kind: "Government", area: "East district", distance: "5.4 km", rating: "4.4", reviews: 214, fee: "₹150", estimate: "₹6,000–₹10,000", color: "peach", icon: Stethoscope, verified: false, departments: ["General medicine", "Paediatrics", "Diagnostics"], doctors: ["First available (demo)"] },
];
const trendData = [
  { date: "Jan 8", value: 5.2 }, { date: "Jan 15", value: 5.5 }, { date: "Jan 22", value: 5.1 },
  { date: "Jan 29", value: 5.8 }, { date: "Feb 5", value: 5.4 }, { date: "Feb 12", value: 5.3 },
  { date: "Feb 19", value: 5.6 },
];
const initialAppointments = [
  { date: "Today", time: "10:30 AM", doctor: "Dr. Asha Rao", specialty: "Cardiology", hospital: "Citylight Community Hospital", status: "Confirmed" },
];
const menuGroups = [
  { title: "Workspace", items: [["Overview", House], ["Find care", Hospital], ["Appointments", CalendarDays], ["Medical records", FileHeart]] },
  { title: "Your health", items: [["Care assistant", Sparkles], ["Indoor navigation", Compass], ["Prescriptions", ClipboardList]] },
];
const navIcons = { Overview: House, "Find care": Hospital, Appointments: CalendarDays, "Medical records": FileHeart, "Care assistant": Sparkles, "Indoor navigation": Compass, Prescriptions: ClipboardList };

function Pill({ children, tone = "neutral" }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function IconButton({ label, children, onClick, className = "" }) {
  return <button aria-label={label} title={label} className={`icon-button ${className}`} onClick={onClick}>{children}</button>;
}

function formatAppointmentDate(date) {
  if (date === "Today" || date === "Tomorrow") return date;
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.valueOf()) ? date : parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function splitAppointmentTime(time) {
  const [clock = "10:30", period = "AM"] = time.split(" ");
  const [hour = "10", minute = "30"] = clock.split(":");
  return { clock: `${hour}:${minute}`, period };
}

function App() {
  const [page, setPage] = useState("Overview");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [role, setRole] = useState("Patient");
  const [appointments, setAppointments] = useState(initialAppointments);
  const [modal, setModal] = useState(null);
  const [selectedHospital, setSelectedHospital] = useState(demoHospitals[0]);
  const [toast, setToast] = useState("");

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  };
  const navigate = (nextPage) => { setPage(nextPage); setMobileMenu(false); };
  const bookAppointment = (hospital, doctor = hospital.doctors[0]) => {
    setSelectedHospital(hospital);
    setModal({ type: "booking", doctor });
  };
  const confirmBooking = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setAppointments((items) => [...items, {
      date: form.get("date") || "Tomorrow", time: form.get("time") || "11:00 AM",
      doctor: form.get("doctor") || "Dr. Asha Rao", specialty: form.get("specialty") || "General medicine",
      hospital: selectedHospital.name, status: "Request sent",
    }]);
    setModal(null);
    navigate("Appointments");
    notify("Appointment request saved in this demo.");
  };
  const removeAppointmentRequest = (index) => {
    setAppointments((items) => items.filter((_, itemIndex) => itemIndex !== index));
    notify("Demo request removed from this session. No hospital was contacted.");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><HeartPulse size={22} strokeWidth={2.2} /></div><div className="brand-name">Medi<span>Guide</span><small>CARE, MADE CLEARER</small></div><IconButton label="Close menu" className="mobile-close" onClick={() => setMobileMenu(false)}><X size={18} /></IconButton></div>
        <div className="workspace-label">YOUR WORKSPACE <ChevronDown size={13} /></div>
        <div className="role-select-wrap">
          <label className="sr-only" htmlFor="role-select">Preview dashboard role</label>
          <UserRound size={16} />
          <select id="role-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Patient</option><option>Hospital staff</option><option>Doctor</option><option>Super admin</option>
          </select>
          <ChevronDown size={14} className="select-chevron" />
        </div>
        {menuGroups.map((group) => <div className="nav-group" key={group.title}>
          <p className="nav-caption">{group.title}</p>
          {group.items.map(([label, Icon]) => <button key={label} onClick={() => navigate(label)} className={`nav-link ${page === label ? "active" : ""}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === "Appointments" && <span className="nav-count">{appointments.length}</span>}</button>)}
        </div>)}
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><p>We’re here to help you find your way.</p><button onClick={() => navigate("Care assistant")}>Visit help centre <ArrowRight size={14} /></button></div>
          <div className="profile-mini"><div className="avatar">AM</div><div><strong>Ananya Mehta</strong><span>Patient account</span></div><MoreHorizontal size={19} className="profile-more" /></div>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <IconButton label="Open menu" className="mobile-menu-button" onClick={() => setMobileMenu(true)}><Menu size={20} /></IconButton>
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{page}</strong></div>
          <div className="topbar-actions"><div className="location-chip"><MapPin size={15} /><span>Hyderabad, Telangana</span><ChevronDown size={13} /></div><IconButton label="Search" onClick={() => navigate("Find care")}><Search size={18} /></IconButton><IconButton label="Notifications" onClick={() => notify("You’re all caught up.")} className="notification-button"><Bell size={18} /><i /></IconButton><div className="top-avatar" title="Ananya Mehta">AM</div></div>
        </header>
        <div className="page-content">
          {page === "Overview" && <Dashboard role={role} appointments={appointments} onNavigate={navigate} onBook={() => bookAppointment(demoHospitals[0])} notify={notify} />}
          {page === "Find care" && <Hospitals onBook={bookAppointment} onRegisterHospital={() => setModal({ type: "hospital" })} onFeedback={() => setModal({ type: "feedback" })} onComplaint={() => setModal({ type: "complaint" })} />}
          {page === "Appointments" && <Appointments appointments={appointments} onBook={() => bookAppointment(demoHospitals[0])} onRemoveRequest={removeAppointmentRequest} />}
          {page === "Medical records" && <Records notify={notify} />}
          {page === "Care assistant" && <Assistant notify={notify} />}
          {page === "Indoor navigation" && <IndoorNavigation notify={notify} />}
          {page === "Prescriptions" && <Prescriptions notify={notify} />}
          {modal && <Modal modal={modal} hospital={selectedHospital} onClose={() => setModal(null)} onSubmit={modal.type === "booking" ? confirmBooking : (event) => { event.preventDefault(); setModal(null); notify(modal.type === "feedback" ? "Thank you—your demo feedback was received." : modal.type === "hospital" ? "Hospital registration draft saved locally. No registration was submitted." : "Your demo report was recorded locally."); }} />}
        </div>
        <footer className="app-footer"><span>© 2025 MediGuide</span><span><ShieldCheck size={14} /> Your health information stays yours</span><button onClick={() => notify("This demo does not collect or store personal health information.")}>Privacy & consent</button></footer>
      </main>
      {mobileMenu && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}
      {toast && <div role="status" className="toast"><CheckCircle2 size={18} />{toast}</div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Dashboard({ role, appointments, onNavigate, onBook, notify }) {
  if (role !== "Patient") return <RoleDashboard role={role} onNavigate={onNavigate} notify={notify} />;
  const next = appointments[0];
  const nextTime = splitAppointmentTime(next?.time || "10:30 AM");
  const title = role === "Patient" ? "Good morning, Ananya" : role === "Hospital staff" ? "Hospital operations" : role === "Doctor" ? "Good morning, Doctor" : "Platform overview";
  const subtitle = role === "Patient" ? "Your health journey, all in one place." : "A demo workspace preview. Connect a verified account to manage live data.";
  return <><PageHeading eyebrow={`${role.toUpperCase()} DASHBOARD · DEMO PREVIEW`} title={title} description={subtitle} action={<button className="button button-outline" onClick={() => onNavigate("Find care")}><MapPin size={16} /> Hyderabad <ChevronDown size={15} /></button>} />
    <section className="welcome-strip"><div className="welcome-copy"><Pill tone="teal"><Sparkles size={12} /> YOUR HEALTH, IN FOCUS</Pill><h2>A little more clarity.<br /><span>A lot more peace of mind.</span></h2><p>Compare verified care options, keep your records close, and feel prepared for your next conversation with a doctor.</p><button className="button button-light" onClick={() => onNavigate("Find care")}>Explore hospitals <ArrowRight size={16} /></button></div><div className="welcome-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="art-cross"><Plus size={88} strokeWidth={1.4} /></div><div className="art-heart"><HeartPulse size={46} /></div><span className="art-dot dot-one"></span><span className="art-dot dot-two"></span><span className="art-dot dot-three"></span></div><div className="welcome-note"><div className="note-icon"><ShieldCheck size={18} /></div><span>Thoughtful care starts<br />with informed choices.</span></div></section>
    <div className="section-title-row"><div><h2>Your care at a glance</h2><p>Fictional demo data · no real patient information</p></div><button className="text-button" onClick={() => onNavigate("Medical records")}>View health summary <ArrowRight size={15} /></button></div>
    <div className="stat-grid">
      <button className="stat-card" onClick={() => onNavigate("Appointments")}><div className="stat-top"><span className="stat-icon stat-violet"><CalendarDays size={18} /></span><span className="stat-trend"><ArrowUpRight size={14} /> Upcoming</span></div><strong>{appointments.length.toString().padStart(2, "0")}</strong><span className="stat-label">Appointments</span><div className="stat-bottom"><span>Next visit</span><span>{next?.date || "Not booked"} <ArrowRight size={13} /></span></div></button>
      <button className="stat-card" onClick={() => onNavigate("Medical records")}><div className="stat-top"><span className="stat-icon stat-mint"><Activity size={18} /></span><span className="stat-trend trend-muted">Last updated</span></div><strong>5.6 <small>mmol/L</small></strong><span className="stat-label">Glucose · example result</span><div className="stat-bottom"><span>Previous example</span><span className="trend-positive"><ArrowDownRight size={14} /> 0.3</span></div></button>
      <button className="stat-card" onClick={() => onNavigate("Prescriptions")}><div className="stat-top"><span className="stat-icon stat-peach"><ClipboardList size={18} /></span><span className="stat-trend trend-muted">Example plan</span></div><strong>02 <small>active</small></strong><span className="stat-label">Medicine reminders</span><div className="stat-bottom"><span>Next reminder</span><span>After lunch <ArrowRight size={13} /></span></div></button>
      <button className="stat-card" onClick={() => onNavigate("Find care")}><div className="stat-top"><span className="stat-icon stat-blue"><Hospital size={18} /></span><span className="stat-trend"><MapPin size={13} /> Nearby</span></div><strong>03</strong><span className="stat-label">Hospitals to explore</span><div className="stat-bottom"><span>Within 6 km</span><span>Compare <ArrowRight size={13} /></span></div></button>
    </div>
    <div className="dashboard-grid">
      <section className="panel upcoming-panel"><div className="panel-heading"><div><h3>Coming up</h3><p>Your next step in care</p></div><button className="text-button" onClick={() => onNavigate("Appointments")}>All appointments <ArrowRight size={14} /></button></div>{next ? <div className="appointment-highlight"><div className="calendar-tile"><span>{formatAppointmentDate(next.date).toUpperCase()}</span><strong>{nextTime.clock}</strong><small>{nextTime.period}</small></div><div className="appointment-details"><Pill tone="green">{next.status}</Pill><h4>{next.doctor}</h4><p>{next.specialty} <span>·</span> {next.hospital}</p><div className="appointment-meta"><span><Clock3 size={14} /> {next.time}</span><span><MapPin size={14} /> Hyderabad</span></div></div><button className="icon-button more-action" aria-label="Appointment options"><MoreHorizontal size={19} /></button></div> : <div className="empty-note">No upcoming appointments. Book a visit when you’re ready.</div>}<div className="appointment-actions"><button className="button button-primary" onClick={onBook}><Plus size={16} /> Book an appointment</button><button className="button button-outline" onClick={() => onNavigate("Indoor navigation")}><Navigation size={15} /> Find your way</button></div></section>
      <section className="panel trend-panel"><div className="panel-heading"><div><h3>Health trends</h3><p>Example glucose readings · mmol/L</p></div><button className="period-button">7 days <ChevronDown size={14} /></button></div><div className="chart-legend"><span><i></i> Glucose</span><Pill tone="neutral">Example values only</Pill></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}><defs><linearGradient id="glucoseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#168a83" stopOpacity={0.17} /><stop offset="95%" stopColor="#168a83" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1f3" /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#98a7b2" }} dy={8} /><YAxis domain={[4.5, 6.5]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#98a7b2" }} /><Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e8edef", fontSize: 12 }} /><Area type="monotone" dataKey="value" stroke="#168a83" strokeWidth={2.5} fill="url(#glucoseFill)" activeDot={{ r: 4, fill: "#168a83" }} /></AreaChart></ResponsiveContainer></div><p className="chart-disclaimer">Illustrative values only. Reference ranges vary; ask your clinician about your results.</p></section>
    </div>
    <div className="section-title-row hospitals-title"><div><h2>Care options near you</h2><p>Explore facilities and compare disclosed estimates</p></div><button className="text-button" onClick={() => onNavigate("Find care")}>Compare hospitals <ArrowRight size={15} /></button></div>
    <div className="hospital-preview-grid">{demoHospitals.slice(0, 2).map((hospital) => <HospitalCard key={hospital.name} hospital={hospital} compact onBook={onBook} />)}</div>
    <div className="safety-strip"><div><ShieldCheck size={19} /><span>Prices shown are illustrative demo estimates, not hospital quotes.</span></div><button onClick={() => onNavigate("Care assistant")}>How estimates work <ArrowRight size={14} /></button></div>
  </>;
}

function RoleDashboard({ role, onNavigate, notify }) {
  const views = {
    "Hospital staff": {
      eyebrow: "HOSPITAL WORKSPACE · DEMO PREVIEW", title: "Hospital operations",
      description: "Manage provider information and incoming care requests. All information below is fictional.",
      stats: [["Departments", "06", "Last updated by your team"], ["Doctor profiles", "12", "8 example verified profiles"], ["Today's appointments", "24", "3 awaiting confirmation"], ["Queue estimate", "18 min", "Example wait time"]],
      heading: "Citylight Community Hospital", copy: "Government · Demo registration #MG-0001 · Verification status: illustrative",
      rows: [["Cardiology", "4 doctors", "₹200 · example fee"], ["General medicine", "6 doctors", "₹150 · example fee"], ["Diagnostics", "2 services", "Estimate needs confirmation"]],
      action: "Manage departments", destination: "Find care",
    },
    Doctor: {
      eyebrow: "DOCTOR WORKSPACE · DEMO PREVIEW", title: "Good morning, Doctor",
      description: "Review your schedule and prepare for patient conversations. This is not a real clinical system.",
      stats: [["Today's visits", "08", "All times local · example"], ["Awaiting confirmation", "02", "Demo requests only"], ["Patient summaries", "03", "Shared with consent · example"], ["Follow-ups", "04", "Example care plan"]],
      heading: "Your next appointments", copy: "Dr. Asha Rao · Cardiology · fictional profile",
      rows: [["10:30 AM", "Cardiology consultation", "Citylight Community Hospital"], ["11:15 AM", "Follow-up visit", "Willow Creek Medical Centre"], ["12:00 PM", "Availability review", "No live patient data"]],
      action: "Open appointments", destination: "Appointments",
    },
    "Super admin": {
      eyebrow: "ADMIN CONSOLE · DEMO PREVIEW", title: "Platform overview",
      description: "Review onboarding and directory quality. The counters and provider records are fictional demo data.",
      stats: [["Hospital registrations", "12", "3 pending review"], ["Verified hospitals", "08", "Example count"], ["Doctor profiles", "34", "5 need verification"], ["Reports to review", "02", "Demo reports only"]],
      heading: "Needs your attention", copy: "Example administrative queue · no real registrations or complaints",
      rows: [["Citylight Community Hospital", "Government · registration check", "Pending · demo"], ["North Quarter Wellness Centre", "Private · doctor credential", "Needs review · demo"], ["Patient report #MG-1042", "Service concern · fictional", "Open · demo"]],
      action: "Review provider directory", destination: "Find care",
    },
  };
  const data = views[role];
  return <><PageHeading eyebrow={data.eyebrow} title={data.title} description={data.description} action={<Pill tone="amber">PREVIEW DATA</Pill>} /><div className="notice-banner"><div className="notice-icon"><ShieldCheck size={18} /></div><div><strong>Role-based demo workspace</strong><p>This role selector is for preview only. A real account must be verified, and server-side authorization controls all data access.</p></div></div><div className="stat-grid role-stats">{data.stats.map(([label, value, note], i) => <div className="stat-card role-stat" key={label}><div className="stat-top"><span className={`stat-icon ${["stat-violet", "stat-mint", "stat-peach", "stat-blue"][i]}`}><Activity size={17} /></span><span className="stat-trend trend-muted">DEMO</span></div><strong>{value}</strong><span className="stat-label">{label}</span><div className="stat-bottom"><span>{note}</span></div></div>)}</div><section className="panel role-workspace"><div className="panel-heading"><div><h3>{data.heading}</h3><p>{data.copy}</p></div><button className="button button-outline" onClick={() => notify("This workspace uses fictional sample data.")}> <ShieldCheck size={15} /> Demo profile</button></div><div className="role-data-list">{data.rows.map(([one, two, three]) => <div className="role-data-row" key={one}><strong>{one}</strong><span>{two}</span><Pill tone="neutral">{three}</Pill><button className="icon-button" aria-label={`View ${one}`} onClick={() => notify("This is an illustrative demo record.")}><ChevronRight size={16} /></button></div>)}</div><div className="role-actions"><button className="button button-primary" onClick={() => onNavigate(data.destination)}>{data.action} <ArrowRight size={15} /></button>{role === "Hospital staff" && <button className="button button-outline" onClick={() => notify("New provider profiles require an authenticated, verified hospital account.")}><Plus size={15} /> Add doctor profile</button>}{role === "Doctor" && <button className="button button-outline" onClick={() => notify("Prescription creation requires a verified doctor account and confirmed care relationship.")}><ClipboardList size={15} /> Create prescription</button>}{role === "Super admin" && <button className="button button-outline" onClick={() => notify("Administrative actions are disabled in this demo.")}><ShieldCheck size={15} /> Open verification queue</button>}</div></section><div className="safety-strip"><div><ShieldCheck size={18} /><span>Real provider verification and patient consent are required for live workflows.</span></div><button onClick={() => onNavigate("Care assistant")}>Read about safety <ArrowRight size={14} /></button></div></>;
}

function HospitalCard({ hospital, compact = false, onBook }) {
  const Icon = hospital.icon;
  return <article className={`hospital-card ${compact ? "hospital-card-compact" : ""}`}><div className={`hospital-illustration ${hospital.color}`}><div className="hospital-illustration-icon"><Icon size={27} /></div><div className="building-lines"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span className="illustration-label">FICTIONAL DEMO</span></div><div className="hospital-card-body"><div className="hospital-name-line"><h3>{hospital.name}</h3>{hospital.verified && <span className="verified-mark" title="Demo verification indicator"><ShieldCheck size={15} /></span>}</div><div className="hospital-meta"><Pill tone={hospital.kind === "Government" ? "blue" : "violet"}>{hospital.kind}</Pill><span><MapPin size={13} /> {hospital.distance} away</span></div><div className="hospital-rating"><Star size={15} fill="currentColor" /><strong>{hospital.rating}</strong><span>({hospital.reviews} demo reviews)</span></div><div className="hospital-services">{hospital.departments.map((dept) => <span key={dept}>{dept}</span>)}</div><div className="hospital-price-row"><div><span>Consultation · demo estimate</span><strong>{hospital.fee}</strong></div><div><span>Treatment estimate · demo</span><strong>{hospital.estimate}</strong></div></div><div className="hospital-card-actions"><button className="button button-primary" onClick={() => onBook(hospital)}>Book a visit <ArrowRight size={15} /></button><button className="button button-outline" onClick={() => onBook(hospital)}>View details</button></div></div></article>;
}

function Hospitals({ onBook, onRegisterHospital, onFeedback, onComplaint }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All hospitals");
  const [department, setDepartment] = useState("Any department");
  const [compared, setCompared] = useState([]);
  const filtered = useMemo(() => demoHospitals.filter((hospital) => (type === "All hospitals" || hospital.kind === type) && (department === "Any department" || hospital.departments.includes(department)) && `${hospital.name} ${hospital.area} ${hospital.departments.join(" ")}`.toLowerCase().includes(query.toLowerCase())), [query, type, department]);
  const comparisonHospitals = compared.length
    ? demoHospitals.filter((hospital) => compared.includes(hospital.name))
    : filtered;
  return <><PageHeading eyebrow="FIND THE RIGHT CARE" title="Care that fits you." description="Compare facilities, services and transparent estimates before you decide." action={<button className="button button-outline" onClick={onRegisterHospital}><Plus size={16} /> Register a hospital</button>} />
    <div className="notice-banner"><div className="notice-icon"><ShieldCheck size={18} /></div><div><strong>Demo directory · no live provider data</strong><p>All facilities, ratings and prices below are fictional examples. A verified badge is illustrative, not a real-world verification.</p></div></div>
    <div className="filter-toolbar"><label className="search-field"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search hospitals, areas, specialties" aria-label="Search hospitals" /><kbd>⌘ K</kbd></label><div className="select-filter"><Filter size={15} /><label className="sr-only" htmlFor="hospital-type">Hospital type</label><select id="hospital-type" value={type} onChange={(e) => setType(e.target.value)}><option>All hospitals</option><option>Government</option><option>Private</option></select><ChevronDown size={13} /></div><div className="select-filter"><label className="sr-only" htmlFor="hospital-department">Department</label><select id="hospital-department" value={department} onChange={(e) => setDepartment(e.target.value)}><option>Any department</option>{["Cardiology", "General medicine", "Diagnostics", "Orthopaedics", "Paediatrics"].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={13} /></div><div className="result-count">{filtered.length} demo results</div></div>
    {filtered.length ?     <div className="hospital-list">{filtered.map((hospital) => <div className="hospital-list-wrap" key={hospital.name}><HospitalCard hospital={hospital} onBook={onBook} /><button className={`compare-toggle ${compared.includes(hospital.name) ? "compare-active" : ""}`} onClick={() => setCompared((items) => items.includes(hospital.name) ? items.filter((name) => name !== hospital.name) : [...items, hospital.name])}>{compared.includes(hospital.name) ? <Check size={14} /> : <Plus size={14} />} {compared.includes(hospital.name) ? "Added to compare" : "Add to compare"}</button></div>)}</div> : <div className="empty-state"><Search size={24} /><h3>No matching demo hospitals</h3><p>Try a different search or remove a filter.</p></div>}
    {compared.length > 0 && <div className="compare-bar"><div><strong>{compared.length} hospitals selected</strong><span>Demo estimates are not quotes.</span></div><div className="compare-selected">{compared.slice(0, 3).map((name) => <span key={name}>{name.split(" ")[0]}</span>)}</div><button className="button button-light" onClick={() => document.getElementById("comparison-table")?.scrollIntoView({ behavior: "smooth" })}>Compare <ArrowDown size={15} /></button></div>}
    <section className="comparison-section" id="comparison-table"><div className="section-title-row"><div><h2>{compared.length ? "Your comparison" : "At a glance"}</h2><p>{compared.length ? `${comparisonHospitals.length} selected demo hospitals · confirm directly with a provider` : "Fictional example estimates · confirm directly with a provider"}</p></div><Pill tone="amber">Not a price quote</Pill></div><div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th>Hospital · demo</th><th>Consult fee</th><th>Example treatment range</th><th>Services</th><th>Rating</th><th></th></tr></thead><tbody>{comparisonHospitals.map((hospital) => <tr key={hospital.name}><td><strong>{hospital.name}</strong><span>{hospital.kind} · {hospital.distance}</span></td><td>{hospital.fee}<span>demo estimate</span></td><td>{hospital.estimate}<span>not a quote</span></td><td>{hospital.departments.slice(0, 2).join(", ")}</td><td><Star size={13} fill="currentColor" /> {hospital.rating}</td><td><button className="text-button" onClick={() => onBook(hospital)}>Book <ArrowRight size={14} /></button></td></tr>)}</tbody></table></div></section>
    <div className="doctor-directory"><div className="section-title-row"><div><h2>Meet your care team</h2><p>Fictional provider profiles · credentials and availability are illustrative</p></div><Pill tone="amber">DEMO PROFILES</Pill></div><div className="doctor-profile-grid">{[{ name: "Dr. Asha Rao", specialty: "Cardiology", hospital: "Citylight Community Hospital", experience: "12 years · example", initials: "AR", accent: "mint" }, { name: "Dr. Nikhil Reddy", specialty: "General medicine", hospital: "Willow Creek Medical Centre", experience: "8 years · example", initials: "NR", accent: "blue" }].map((doctor) => <article className="doctor-profile-card" key={doctor.name}><div className={`doctor-avatar ${doctor.accent}`}>{doctor.initials}</div><div className="doctor-profile-copy"><div className="doctor-name-line"><h3>{doctor.name}</h3><ShieldCheck size={14} /></div><p>{doctor.specialty} · {doctor.experience}</p><span><Hospital size={13} /> {doctor.hospital}</span><div className="doctor-fee"><span>Consultation · demo estimate</span><strong>₹200–₹650</strong></div></div><button className="button button-outline" onClick={() => onBook(demoHospitals.find((hospital) => hospital.name === doctor.hospital) || demoHospitals[0], doctor.name)}>Request visit</button></article>)}</div></div><div className="feedback-actions"><div><h3>Help us keep care accountable</h3><p>Share feedback or report an issue. Demo reports are not sent to any provider.</p></div><div><button className="button button-outline" onClick={onFeedback}><MessageCircle size={15} /> Leave feedback</button><button className="button button-outline" onClick={onComplaint}><MessageSquareWarning size={15} /> Report an issue</button></div></div>
  </>;
}

function Appointments({ appointments, onBook, onRemoveRequest }) {
  return <><PageHeading eyebrow="YOUR CARE PLAN" title="Appointments" description="Keep upcoming visits and requests in one place." action={<button className="button button-primary" onClick={onBook}><Plus size={16} /> Book appointment</button>} /><div className="notice-banner"><div className="notice-icon"><CalendarDays size={18} /></div><div><strong>Demo appointments only</strong><p>Booking requests stay in this browser demo; no hospital is contacted and no real slot is reserved.</p></div></div><section className="panel appointments-page-panel"><div className="panel-heading"><div><h3>Upcoming visits</h3><p>{appointments.length} appointments in your demo timeline</p></div><Pill tone="green"><span className="status-dot"></span> All times local</Pill></div>{appointments.map((item, index) => <div className="appointment-row" key={`${item.hospital}-${index}`}><div className="appointment-date"><span>{formatAppointmentDate(item.date)}</span><strong>{item.time}</strong></div><div className="appointment-details"><Pill tone={item.status === "Confirmed" ? "green" : "amber"}>{item.status}</Pill><h4>{item.doctor}</h4><p>{item.specialty} · {item.hospital}</p><div className="appointment-meta"><span><MapPin size={14} /> Hyderabad, Telangana</span><span><Clock3 size={14} /> Estimated visit: 30 minutes</span></div></div>{item.status === "Request sent" ? <button className="button button-outline" onClick={() => onRemoveRequest(index)}>Remove request</button> : <Pill tone="neutral">Demo only</Pill>}</div>)}</section><section className="panel appointment-prep"><div className="prep-icon"><ClipboardList size={20} /></div><div><h3>Get ready for your visit</h3><p>Bring your current medicines and any recent test reports. Your doctor can advise which documents are relevant.</p></div><button className="text-button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>View checklist <ArrowRight size={14} /></button></section></>;
}

function Records({ notify }) {
  const [period, setPeriod] = useState("7 days");
  const [uploaded, setUploaded] = useState([]);
  const fileChanged = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length) {
      setUploaded((items) => [...items, ...files.map((file) => file.name)]);
      notify(`${files.length} file${files.length > 1 ? "s" : ""} added to this local demo view. Not uploaded.`);
    }
    event.target.value = "";
  };
  const periodData = period === "7 days" ? trendData.slice(-2) : period === "1 month" ? trendData.slice(-4) : trendData;
  return <><PageHeading eyebrow="YOUR HEALTH, YOUR RECORDS" title="Medical records" description="Keep reports together and follow changes over time." action={<label className="button button-primary upload-button"><Upload size={16} /> Add a report<input type="file" accept=".pdf,.png,.jpg,.jpeg" multiple onChange={fileChanged} /></label>} /><div className="notice-banner"><div className="notice-icon"><ShieldCheck size={18} /></div><div><strong>Private by design · demo mode</strong><p>Files selected here stay on this device for this demo only. No OCR, cloud upload or real medical information is used.</p></div><button className="text-button" onClick={() => notify("Manage permissions in a connected account.")}>Manage consent</button></div><div className="records-layout"><section className="panel record-chart-panel"><div className="panel-heading"><div><h3>Glucose trend</h3><p>Example readings · mmol/L</p></div><select className="period-button" aria-label="Trend period" value={period} onChange={(e) => setPeriod(e.target.value)}><option>7 days</option><option>1 month</option><option>6 weeks</option></select></div><div className="record-summary"><div><span>Latest example</span><strong>5.6 <small>mmol/L</small></strong></div><div><span>Previous example</span><strong className="positive-change"><ArrowDownRight size={16} /> 0.3 <small>mmol/L</small></strong></div><Pill tone="teal">Within example range</Pill></div><div className="record-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={periodData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="recordFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a8bdf" stopOpacity={0.15} /><stop offset="90%" stopColor="#3a8bdf" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1f3" /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#98a7b2" }} /><YAxis domain={[4.5, 6.5]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#98a7b2" }} /><Tooltip /><Area type="monotone" dataKey="value" stroke="#478fcf" strokeWidth={2.5} fill="url(#recordFill)" /></AreaChart></ResponsiveContainer></div><div className="range-note"><span className="range-indicator"></span><span>Example reference range: 3.9–6.1 mmol/L</span><button onClick={() => notify("Ranges vary by test, lab and personal context. Ask your clinician.")}>About ranges <CircleHelp size={14} /></button></div></section><section className="panel values-panel"><div className="panel-heading"><div><h3>Recent results</h3><p>Fictional example data</p></div><span className="text-button" aria-label="All demo results are shown">All results shown</span></div><div className="result-item"><div className="result-icon"><Activity size={16} /></div><div><strong>Glucose · fasting</strong><span>Feb 19, 2025 · Demo Lab</span></div><div className="result-value"><strong>5.6</strong><Pill tone="green">In range*</Pill></div></div><div className="result-item"><div className="result-icon lavender"><Activity size={16} /></div><div><strong>Vitamin D</strong><span>Jan 29, 2025 · Demo Lab</span></div><div className="result-value"><strong>31</strong><Pill tone="amber">Review*</Pill></div></div><div className="result-item"><div className="result-icon peach"><FileHeart size={16} /></div><div><strong>Annual check-up</strong><span>Jan 08, 2025 · Demo Clinic</span></div><div className="result-value"><Pill tone="neutral">Report</Pill></div></div><p className="range-footnote">*Illustrative classifications, not clinical advice. Always use the range and interpretation on your actual lab report.</p></section></div><section className="panel uploaded-records"><div className="panel-heading"><div><h3>Your uploaded documents</h3><p>Documents selected on this device · not stored by MediGuide</p></div><FilePlus2 size={19} className="muted-icon" /></div>{uploaded.length === 0 ? <label className="drop-zone"><Upload size={19} /><strong>Choose a report from this device</strong><span>PDF, JPG or PNG · local preview only</span><input type="file" accept=".pdf,.png,.jpg,.jpeg" multiple onChange={fileChanged} /></label> : uploaded.map((name, i) => <div className="file-row" key={`${name}-${i}`}><FileHeart size={17} /><span>{name}</span><Pill tone="neutral">Local only</Pill><button aria-label={`Remove ${name}`} onClick={() => setUploaded((items) => items.filter((_, index) => index !== i))}><X size={15} /></button></div>)}</section><div className="ai-explanation"><Sparkles size={17} /><p><strong>About AI explanations.</strong> When enabled, explanations can help you understand terms and spot questions to ask. They can be incomplete and do not replace a clinician’s advice.</p></div></>;
}

function Assistant({ notify }) {
  const [symptoms, setSymptoms] = useState("");
  const [language, setLanguage] = useState("English");
  const [messages, setMessages] = useState([{ role: "assistant", text: "Hello Ananya. I can help you organize what you’re experiencing and prepare questions for your clinician. I can’t diagnose or prescribe. What would you like help with today?" }]);
  const [visitSummary, setVisitSummary] = useState("");
  const [listening, setListening] = useState(false);
  const createSummary = () => {
    const notes = messages.filter((message) => message.role === "user").map((message) => message.text);
    if (!notes.length) {
      notify("Share a note with the assistant before creating your visit summary.");
      return;
    }
    setVisitSummary(`What I would like to discuss:\n${notes.map((note) => `• ${note}`).join("\n")}\n\nQuestions for my clinician:\n• What should I know about these concerns?\n• What are the appropriate next steps?`);
  };
  const submit = (event) => {
    event.preventDefault();
    if (!symptoms.trim()) return;
    const text = symptoms.trim();
    setMessages((items) => [...items, { role: "user", text }, { role: "assistant", text: "Thank you for sharing. I can’t determine the cause or recommend treatment. If you describe when this started, how it affects you, and any questions you have, I can help format a summary to take to a licensed clinician. If symptoms are severe, sudden, or rapidly worsening, seek urgent in-person care." }]);
    setSymptoms("");
  };
  const startSpeech = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { notify("Speech recognition is not available in this browser."); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = language === "Telugu" ? "te-IN" : language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); notify("Could not start speech recognition. Check microphone permission."); };
    recognition.onresult = (event) => setSymptoms((value) => `${value}${value ? " " : ""}${event.results[0][0].transcript}`);
    recognition.start();
  };
  return <><PageHeading eyebrow="A FRIENDLY PLACE TO START" title="Care assistant" description="Organize your thoughts and get ready to talk with a healthcare professional." action={<div className="language-select"><Languages size={16} /><label className="sr-only" htmlFor="assistant-language">Assistant language</label><select id="assistant-language" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="English">English</option><option value="Telugu">తెలుగు · Telugu</option><option value="Hindi">हिन्दी · Hindi</option></select><ChevronDown size={13} /></div>} /><div className="assistant-layout"><section className="assistant-chat panel"><div className="assistant-banner"><div className="assistant-orb"><Sparkles size={23} /></div><div><strong>MediGuide companion</strong><span>Health education · not medical care</span></div><Pill tone="green"><i className="status-dot"></i> Ready</Pill></div><div className="chat-messages" aria-live="polite">{messages.map((message, index) => <div className={`chat-message ${message.role === "user" ? "chat-user" : ""}`} key={index}><div className="chat-avatar">{message.role === "user" ? "AM" : <Sparkles size={14} />}</div><div><span className="message-label">{message.role === "user" ? "You" : "MediGuide assistant · Demo"}</span><p>{message.text}</p></div></div>)}</div><form className="chat-input" onSubmit={submit}><textarea rows="2" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Share what’s on your mind, or what you’d like to ask…" aria-label="Message the care assistant" /><div className="chat-input-actions"><span>Your message is only shown in this local demo.</span><div><button type="button" className={`icon-button ${listening ? "listening" : ""}`} aria-label="Dictate message" onClick={startSpeech}><Mic size={17} /></button><button className="button button-primary" type="submit" disabled={!symptoms.trim()}>Send <ArrowRight size={15} /></button></div></div></form></section><aside className="assistant-side"><div className="emergency-card"><div className="emergency-icon"><HeartPulse size={19} /></div><h3>Is it an emergency?</h3><p>For severe chest pain, difficulty breathing, sudden weakness, heavy bleeding or another life-threatening concern, contact local emergency services or go to the nearest emergency department now.</p><div className="emergency-number"><span>India emergency number</span><strong>112</strong><small>Confirm local availability · demo information</small></div></div><div className="panel summary-card"><div className="summary-title"><ClipboardList size={17} /><h3>Visit summary</h3></div><p>Prepare a short note to share with your clinician. Your own words matter most.</p><ul><li><Check size={13} /> What you’re experiencing</li><li><Check size={13} /> When it started</li><li><Check size={13} /> Medicines and allergies</li><li><Check size={13} /> Questions you’d like to ask</li></ul><button className="button button-outline full-width" onClick={createSummary}>Create a summary</button>{visitSummary && <div className="visit-summary-output" aria-live="polite"><strong>Local visit note · not saved</strong><pre>{visitSummary}</pre></div>}</div><div className="safety-note"><ShieldCheck size={16} /><span>This assistant does not diagnose, prescribe or replace professional advice.</span></div></aside></div><div className="assistant-disclaimer">AI-generated information can be incomplete or inaccurate. Never delay urgent care to use this assistant.</div></>;
}

function IndoorNavigation({ notify }) {
  const [floor, setFloor] = useState("Ground floor");
  const [destination, setDestination] = useState("Cardiology");
  const [directionLanguage, setDirectionLanguage] = useState("English");
  const [route, setRoute] = useState(false);
  const sayRoute = () => {
    const synth = window.speechSynthesis;
    if (!synth) { notify("Text-to-speech is not available in this browser."); return; }
    const directions = {
      English: `From the main entrance, continue to the information desk and follow the signs to ${destination}. Ask staff for help if you need assistance.`,
      Telugu: `ప్రధాన ప్రవేశ ద్వారం నుండి సమాచార కేంద్రం వరకు నేరుగా వెళ్లి, ${destination} సూచికలను అనుసరించండి. సహాయం కావాలంటే సిబ్బందిని అడగండి.`,
      Hindi: `मुख्य प्रवेश द्वार से सूचना कक्ष तक सीधे जाएँ और ${destination} के संकेतों का पालन करें। सहायता के लिए कर्मचारियों से पूछें।`,
    };
    const phrase = directions[directionLanguage];
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = directionLanguage === "Telugu" ? "te-IN" : directionLanguage === "Hindi" ? "hi-IN" : "en-IN";
    synth.speak(utterance);
  };
  return <>
    <PageHeading eyebrow="FEEL CONFIDENT FINDING YOUR WAY" title="Indoor navigation" description="A simple, floor-by-floor guide for your hospital visit." action={<button className="button button-outline" onClick={() => notify("QR entry points are illustrative; this demo cannot scan a real hospital QR code.")}><span className="qr-icon">▦</span> Scan entry QR</button>} />
    <div className="notice-banner"><div className="notice-icon"><MapPin size={18} /></div><div><strong>Illustrative indoor map</strong><p>Demo routes and floor plans are fictional and are not linked to any real hospital. Ask staff to confirm your route.</p></div><Pill tone="amber">DEMO MAP</Pill></div>
    <div className="indoor-layout">
      <section className="panel floor-panel">
        <div className="map-topline"><div><span className="map-live-dot"></span> CITYLIGHT COMMUNITY HOSPITAL · FICTIONAL</div><button onClick={() => notify("Map is a fictional example.")}><MoreHorizontal size={18} /></button></div>
        <div className="floor-tabs">{["Ground floor", "1st floor", "2nd floor"].map((item) => <button className={floor === item ? "floor-active" : ""} key={item} onClick={() => { setFloor(item); setRoute(false); }}>{item}</button>)}</div>
        <div className={`floor-map floor-${floor[0]}`}>
          <div className="map-grid"></div>
          <div className="map-room room-entrance"><span>MAIN ENTRANCE</span><MapPin size={18} /></div>
          <div className="map-room room-info"><span>Information</span><CircleHelp size={16} /></div>
          <div className="map-room room-care"><span>{floor === "Ground floor" ? "Cardiology" : floor === "1st floor" ? "Paediatrics" : "Orthopaedics"}</span><HeartPulse size={17} /></div>
          <div className="map-room room-lift"><span>Lift</span><ArrowUpRight size={15} /></div>
          <div className="map-room room-rest"><span>Restrooms</span><UsersRound size={15} /></div>
          <div className="map-corridor corridor-one"></div><div className="map-corridor corridor-two"></div>
          {route && <svg className="route-line" viewBox="0 0 640 400" preserveAspectRatio="none" aria-label="Illustrative route"><path d="M75 310 L205 310 L205 185 L415 185 L415 95 L535 95" /></svg>}
          <span className="map-scale">NOT TO SCALE</span>
        </div>
        <div className="map-legend"><span><i className="legend-dot teal-dot"></i> You are here</span><span><i className="legend-dot blue-dot"></i> Departments</span><span><i className="legend-dot gray-dot"></i> Facilities</span></div>
      </section>
      <aside className="indoor-sidebar">
        <section className="panel route-panel">
          <div className="route-panel-title"><div className="route-icon"><Navigation size={17} /></div><div><h3>Plan a route</h3><span>Citylight · demo map</span></div></div>
          <label htmlFor="route-destination">Choose a destination</label>
          <select id="route-destination" value={destination} onChange={(e) => setDestination(e.target.value)}><option>Cardiology</option><option>Information desk</option><option>Paediatrics</option><option>Orthopaedics</option><option>Laboratory</option><option>Pharmacy</option></select>
          <label htmlFor="route-floor">Starting floor</label>
          <select id="route-floor" value={floor} onChange={(e) => setFloor(e.target.value)}><option>Ground floor</option><option>1st floor</option><option>2nd floor</option></select>
          <label className="voice-language-label" htmlFor="directions-language">Voice language</label>
          <select id="directions-language" value={directionLanguage} onChange={(e) => setDirectionLanguage(e.target.value)}><option>English</option><option>Telugu</option><option>Hindi</option></select>
          <button className="button button-primary full-width route-button" onClick={() => setRoute(true)}><Navigation size={16} /> Show route</button>
          <button className="button button-outline full-width" onClick={sayRoute}><AudioLines size={16} /> Speak directions · {directionLanguage}</button>
          {route && <div className="route-instructions"><strong><span>01</span> Start at main entrance</strong><p>Continue straight to the information desk, then follow the green signs for {destination}. Ask staff if you need step-free access.</p><Pill tone="teal"><Clock3 size={12} /> About 4 min · example</Pill></div>}
        </section>
        <section className="panel accessibility-card"><div className="access-icon"><Heart size={16} /></div><div><h3>Need a little extra help?</h3><p>Ask hospital staff about wheelchair support, lifts and quiet waiting areas.</p><button onClick={() => notify("Demo: please ask on-site staff for assistance.")}>Accessibility options <ArrowRight size={13} /></button></div></section>
      </aside>
    </div>
  </>;
}

function Prescriptions({ notify }) {
  const [reminders, setReminders] = useState([true, true]);
  const medicines = [{ name: "Example medicine A", dose: "As prescribed · 1 tablet", instruction: "After breakfast", times: "8:30 AM", color: "mint", doctor: "Dr. Asha Rao" }, { name: "Example medicine B", dose: "As prescribed · 1 tablet", instruction: "After dinner", times: "8:00 PM", color: "lavender", doctor: "Dr. Asha Rao" }];
  return <><PageHeading eyebrow="FOLLOW YOUR DOCTOR'S PLAN" title="Prescriptions" description="A clear schedule for medicines prescribed by your care team." action={<button className="button button-outline" onClick={() => notify("Only a licensed clinician can create or change a prescription.")}><Plus size={16} /> Add prescription</button>} /><div className="notice-banner"><div className="notice-icon"><ShieldCheck size={18} /></div><div><strong>Fictional example schedule</strong><p>These are not real prescriptions. Use only a medicine plan provided by your licensed clinician. Never start, stop or change a dose based on this demo.</p></div></div><div className="prescription-summary-grid"><div className="summary-stat"><div className="stat-icon stat-mint"><ClipboardList size={18} /></div><strong>02</strong><span>Example active prescriptions</span></div><div className="summary-stat"><div className="stat-icon stat-violet"><AlarmClock size={18} /></div><strong>02</strong><span>Example daily reminders</span></div><div className="summary-stat refill-stat"><div className="stat-icon stat-peach"><FileHeart size={18} /></div><strong>Doctor-authorized</strong><span>Only your clinician can update your plan</span></div></div><section className="panel schedule-panel"><div className="panel-heading"><div><h3>Today's schedule</h3><p>Example plan · fictional doctor profile</p></div><Pill tone="teal"><CalendarDays size={13} /> Wednesday, Feb 19</Pill></div><div className="schedule-timeline">{medicines.map((item, index) => <div className="schedule-row" key={item.name}><div className="schedule-time"><strong>{item.times}</strong><span>{index === 0 ? "MORNING" : "EVENING"}</span></div><div className={`medicine-symbol ${item.color}`}><Activity size={17} /></div><div className="medicine-details"><strong>{item.name}</strong><span>{item.dose}</span><span className="meal-instruction"><span className="meal-dot"></span> {item.instruction}</span><small>Demo plan attributed to {item.doctor}</small></div><label className="reminder-toggle"><input type="checkbox" checked={reminders[index]} onChange={(e) => setReminders((items) => items.map((enabled, itemIndex) => itemIndex === index ? e.target.checked : enabled))} /><span></span><i>{reminders[index] ? "Reminder on" : "Reminder off"}</i></label><button className="icon-button" aria-label="Medicine options" onClick={() => notify("Ask your prescribing clinician about this medicine.")}><MoreHorizontal size={17} /></button></div>)}</div><div className="schedule-footer"><Bell size={15} /><span>Reminder preferences are local to this demo. No notifications are sent.</span><button onClick={() => notify("Reminder settings are demo-only.")}>Notification settings <ArrowRight size={13} /></button></div></section><div className="prescription-warning"><HeartPulse size={17} /><p><strong>Important:</strong> If you think you may be having a serious reaction to a medicine, seek urgent medical help. Don’t wait for an app reminder.</p></div></>;
}

function Modal({ modal, hospital, onClose, onSubmit }) {
  const isBooking = modal.type === "booking";
  const isHospitalRegistration = modal.type === "hospital";
  const title = isBooking ? "Request an appointment" : isHospitalRegistration ? "Register a hospital" : modal.type === "feedback" ? "Share your feedback" : "Report an issue";
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-heading"><div className="modal-heading"><div><Pill tone="amber">DEMO ONLY</Pill><h2 id="modal-heading">{title}</h2><p>{isBooking ? `Fictional provider · ${hospital.name}` : "This information stays in the local demo and is not sent to a provider."}</p></div><IconButton label="Close" onClick={onClose}><X size={19} /></IconButton></div><form onSubmit={onSubmit}>{isBooking ? <><div className="form-grid"><label>Doctor<select name="doctor" defaultValue={modal.doctor || "Dr. Asha Rao"}><option>Dr. Asha Rao</option><option>Dr. Nikhil Reddy</option><option>First available (demo)</option></select></label><label>Department<select name="specialty"><option>Cardiology</option><option>General medicine</option><option>Diagnostics</option><option>Orthopaedics</option></select></label><label>Preferred date<input type="date" name="date" required min={new Date().toISOString().slice(0, 10)} /></label><label>Preferred time<select name="time"><option>10:30 AM</option><option>11:00 AM</option><option>2:00 PM</option><option>3:30 PM</option></select></label></div><label className="form-check"><input type="checkbox" required /> I understand this is a demo request; no appointment is reserved.</label></> : isHospitalRegistration ? <><div className="form-grid"><label>Hospital name<input name="hospitalName" required maxLength="180" placeholder="Registered legal name" /></label><label>Ownership type<select name="ownership"><option>Government</option><option>Private</option><option>Other</option></select></label><label>Registration number<input name="registration" required maxLength="100" placeholder="Provider registration ID" /></label><label>Contact email<input name="email" type="email" required maxLength="254" placeholder="team@example.org" /></label></div><label className="modal-label">Hospital address<textarea name="address" rows="2" required maxLength="500" placeholder="Full registered address" /></label><label className="form-check"><input type="checkbox" required /> I understand submissions require credential verification and this demo does not send the registration.</label></> : <><label className="modal-label">{modal.type === "feedback" ? "Your feedback" : "What happened?"}<textarea rows="4" placeholder={modal.type === "feedback" ? "Tell us about your experience…" : "Please share details (avoid including sensitive health or identity information)…"} required /></label>{modal.type === "feedback" && <label className="modal-label">Rating <select defaultValue="5"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label>}<label className="form-check"><input type="checkbox" required /> I understand this demo does not transmit my report.</label></>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">{isBooking ? "Save demo request" : isHospitalRegistration ? "Save registration draft" : "Submit demo feedback"} <ArrowRight size={15} /></button></div></form></section></div>;
}

export default App;
