import fullLogo from '../assets/bigwigsLogo.webp'
import logoMark from '../assets/logoMark.webp'
import workosLogo from '../assets/workosLogo.webp'

/**
 * The header lockup: the company, a thin divider, then "WorkOS". `fullLogo` uses the two logo
 * images; otherwise it is the B mark with both names typeset. Styled in theme.css.
 */
const Brand = ({ className = '', fullLogo: useFullLogo = false }: { className?: string; fullLogo?: boolean }) => (
  <span role="img" aria-label="Bigwigs WorkOS" className={`app-brand ${className}`}>
    {useFullLogo ? (
      <img src={fullLogo} alt="" width={600} height={220} decoding="async" className="app-brand-logo" />
    ) : (
      <>
        <img src={logoMark} alt="" width={64} height={89} decoding="async" className="app-brand-mark" />
        <span aria-hidden="true" className="app-brand-company">
          Bigwigs<small>Technologies</small>
        </span>
      </>
    )}
    <span aria-hidden="true" className="app-brand-divider" />
    {useFullLogo ? (
      <>
        <img src={workosLogo} alt="" width={735} height={218} className="app-brand-workos" />
        {/* Phones in the app header show the mark alone; theme.css hides this elsewhere. */}
        <img src={logoMark} alt="" width={64} height={89} className="app-brand-mark app-brand-mark-phone" />
      </>
    ) : (
      <span aria-hidden="true" className="app-brand-product">
        Work<em>OS</em>
      </span>
    )}
  </span>
)

export default Brand
