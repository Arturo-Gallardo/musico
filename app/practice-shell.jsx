import Link from "next/link";

export function Icon({ name, size = 20 }) {
  const paths = {
    music: <><path d="M9 18V5l12-2v13M9 9l12-2" /><ellipse cx="6" cy="18" rx="3" ry="2" /><ellipse cx="18" cy="16" rx="3" ry="2" /></>,
    finder: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
    intervals: <path d="M3 12h3l2-7 4 14 3-10 2 3h4" />,
    play: <path d="m9 5 11 7-11 7Z" fill="currentColor" strokeLinejoin="round" />,
    pause: <path d="M9 5v14m6-14v14" strokeWidth="2.5" />,
    next: <><path d="m6 5 10 7-10 7Z" fill="currentColor" strokeLinejoin="round" /><path d="M19 5v14" /></>,
    minus: <path d="M5 12h14" />,
    plus: <path d="M5 12h14M12 5v14" />,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

const tools = [
  { href: "/", label: "Note Finder", icon: "finder" },
  { href: "/intervals", label: "Interval Identifier", icon: "intervals" },
];

export function PracticeShell({ current, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Musico home">
          <Icon name="music" size={19} /> Musico
        </Link>
        <nav aria-label="Practice tools">
          {tools.map(({ href, label, icon }) => (
            <Link key={href} className="nav-link" href={href} aria-current={current === href ? "page" : undefined}>
              <Icon name={icon} size={19} /> {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main">
        <div className="workspace">{children}</div>
      </main>
    </div>
  );
}
