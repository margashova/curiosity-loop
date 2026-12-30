import { useState } from 'react'
import { paragraphs } from '../lib/paragraphs'

// The first paragraph, with the rest behind "Read more".
export default function FactText({ text, aside }) {
  const [open, setOpen] = useState(false)
  const all = paragraphs(text)

  return (
    <>
      <div className="fact-text">
        {(open ? all : all.slice(0, 1)).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <div className="fact-foot">
        {all.length > 1 && (
          <button className="read-more" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Show less' : 'Read more'}
          </button>
        )}
        {aside && <span>{aside}</span>}
      </div>
    </>
  )
}
