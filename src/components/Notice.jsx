export default function Notice({ title, children, onRetry }) {
  return (
    <main className="notice" role={onRetry ? 'alert' : undefined}>
      <h1 className="display lg">{title}</h1>
      <p>{children}</p>
      {onRetry && <button className="btn-line solid" onClick={onRetry}>Try again</button>}
    </main>
  )
}
