/** The HRM's footer: product and version, copyright, and how to get help. */
const APP_VERSION = '1.1.1'

export default function Footer() {
  return (
    <footer className="app-footer flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
      <span>Bigwigs WorkOS v{APP_VERSION}</span>
      <span>&copy; {new Date().getFullYear()} Bigwigs Technologies</span>
      <a href="mailto:hr@mail.bigwigstech.com" className="app-footer-link">
        Contact HR
      </a>
    </footer>
  )
}
