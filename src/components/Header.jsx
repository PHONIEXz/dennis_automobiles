import { Menu, X, ArrowUpRight } from 'lucide-react'

export default function Header({ menuOpen, setMenuOpen, onEnquire }) {
  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="Dennis Automobiles home">
        <img
          src="/dennis-logo.webp"
          alt="Dennis Automobiles"
          className="brand-logo"
        />
      </a>

      <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
        <a href="/catalogue" onClick={() => setMenuOpen(false)}>
          Our vehicles
        </a>
        <a href="#about" onClick={() => setMenuOpen(false)}>
          About us
        </a>
        <a href="#process" onClick={() => setMenuOpen(false)}>
          How it works
        </a>

        <a href="#buyer-guide" onClick={() => setMenuOpen(false)}>Buying and delivery</a>

        <button
          className="nav-mobile-cta"
          onClick={() => {
            setMenuOpen(false)
            onEnquire()
          }}
        >
          Make an enquiry
        </button>
      </nav>

      <button className="header-cta" onClick={onEnquire}>
        Make an enquiry <ArrowUpRight size={16} />
      </button>

      <button
        className="menu-toggle"
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>
    </header>
  )
}