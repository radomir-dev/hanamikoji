function onLinkClick(event, path, onNavigate) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  onNavigate(path);
}

function BrandLink({ onNavigate }) {
  return (
    <a
      className="app-brand"
      href="/debugger"
      data-route="debugger"
      onClick={(event) => onLinkClick(event, "/debugger", onNavigate)}
    >
      <span className="brand-mark">花</span>
      <span>
        <strong>Hanamikoji</strong>
        <span className="sub">debugger i reviewer</span>
      </span>
    </a>
  );
}

function RouteTabs({ onNavigate }) {
  return (
    <nav className="app-tabs" aria-label="Narzędzia">
      <a href="/debugger" data-route="debugger" onClick={(event) => onLinkClick(event, "/debugger", onNavigate)}>
        Debugger
      </a>
      <a href="/reviewer" data-route="review" onClick={(event) => onLinkClick(event, "/reviewer", onNavigate)}>
        Reviewer
      </a>
    </nav>
  );
}

function ThemeToggle({ onToggle }) {
  return (
    <button
      type="button"
      className="ghost theme-toggle"
      title="Przełącz motyw"
      aria-label="Przełącz motyw"
      onClick={onToggle}
    >
      <span className="to-dark">Ciemny</span>
      <span className="to-light">Jasny</span>
    </button>
  );
}

export function AppNav({ onNavigate, onToggleTheme }) {
  return (
    <header className="app-nav">
      <BrandLink onNavigate={onNavigate} />
      <RouteTabs onNavigate={onNavigate} />
      <ThemeToggle onToggle={onToggleTheme} />
    </header>
  );
}
