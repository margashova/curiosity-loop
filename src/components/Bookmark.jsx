export default function Bookmark({ saved, onToggle }) {
  return (
    <button className="bookmark" aria-pressed={saved} aria-label="Save this fact" title={saved ? 'Remove from Saved' : 'Save this fact'} onClick={onToggle}>
      <svg aria-hidden="true" width="18" height="22" viewBox="0 0 18 22">
        <path d="M3 2.5h12v17l-6-4.5-6 4.5z" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
