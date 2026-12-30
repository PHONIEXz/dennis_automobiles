import { signOut } from '../pages/Access'
import { Menu, X } from 'lucide-react'

export default function Header({ menuOpen, setMenuOpen, member }) {
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Dennis Automobiles home">
        <img
          src="/dennis-logo.webp"
          alt="Dennis Automobiles"
          className="brand-logo"
        />
      </a>

      <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
        <a href={member ? '/catalogue' : '#inventory'} onClick={() => setMenuOpen(false)}>
          Our vehicles
        </a>
        <a href="#about" onClick={() => setMenuOpen(false)}>
          About us
        </a>
        <a href="#process" onClick={() => setMenuOpen(false)}>
          How it works
        </a>

        <a href="#buyer-guide" onClick={() => setMenuOpen(false)}>Buying and delivery</a>

      </nav>
      <div className="access-links">
        {member ? <>
          <a href="/customer">Customer Dashboard</a>
          <button onClick={signOut}>Log out</button>
        </> : <>
          <a href="/login">Log in</a>
          <a className="primary-btn" href="/signup">Sign up</a>
        </>}
      </div>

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