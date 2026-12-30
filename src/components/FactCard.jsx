import { useCategories } from '../lib/categories'
import { useSaved } from '../lib/saved'
import Bookmark from './Bookmark'
import FactText from './FactText'

// `saving` lets a page share the card's saved state with its own button.
export default function FactCard({ fact, date, saving, onChange }) {
  const { colorOf } = useCategories()
  const own = useSaved(fact, onChange)
  const { saved, failed, toggle } = saving || own

  return (
    <li className="fact-card">
      <div className="fact-meta">
        <span className="tag" style={{ background: colorOf(fact.category) }}>{fact.topic_name}</span>
        <Bookmark saved={saved} onToggle={toggle} />
      </div>
      {fact.title && <h3 className="display">{fact.title}</h3>}
      <FactText text={fact.fact_text} aside={date} />
      {failed && <p className="problem" role="alert">Couldn’t save. Try again.</p>}
    </li>
  )
}
