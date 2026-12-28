import { Menu, X, ArrowUpRight } from 'lucide-react'

export default function Header({ menuOpen, setMenuOpen, onEnquire }) {
  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="Dennis Automobiles home">
        <span className="brand-mark">D<span>.</span></span>
        <span className="brand-name">DENNIS <b>AUTOMOBILES</b></span>
      </a>
      <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
        <a href="#inventory" onClick={() => setMenuOpen(false)}>Our vehicles</a>
        <a href="#about" onClick={() => setMenuOpen(false)}>About us</a>
        <a href="#process" onClick={() => setMenuOpen(false)}>How it works</a>
        <button className="nav-mobile-cta" onClick={() => { setMenuOpen(false); onEnquire() }}>Make an enquiry</button>
      </nav>
      <button className="header-cta" onClick={onEnquire}>Make an enquiry <ArrowUpRight size={16} /></button>
      <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <X /> : <Menu />}
      </button>
    </header>
  )
}