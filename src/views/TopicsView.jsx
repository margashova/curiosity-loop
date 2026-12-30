import { useCallback, useEffect, useRef, useState } from 'react'
import { useCategories } from '../lib/categories'
import { commitDelete, deleteOnExit, finishRemovals, forgetRemoval, holdRemoval } from '../lib/removals'
import { supabase } from '../lib/supabase'
import AddTopicForm from '../components/AddTopicForm'
import { Backdrop } from '../components/Drawings'
import NewCategory from '../components/NewCategory'
import Notice from '../components/Notice'
import SurpriseMe from '../components/SurpriseMe'
import TopicItem from '../components/TopicItem'

const UNDO_MS = 10000

export default function TopicsView() {
  const { categories, canEdit, add, restore, remove, colorOf, labelOf } = useCategories()
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [problem, setProblem] = useState(null)
  const [category, setCategory] = useState('')
  const [removed, setRemoved] = useState(null)
  const nameRef = useRef(null)
  const pending = useRef(null) // the topic waiting out its Undo time

  const load = useCallback(async () => {
    setLoading(true)
    await finishRemovals() // or a topic just removed would be listed again
    const { data, error } = await supabase.from('topics_with_stats').select('*').order('name')
    setLoadError(error?.message || null)
    setTopics(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // A removed topic is only deleted once Undo is gone, so undoing keeps its facts.
  const commitRemoval = useCallback(async () => {
    const waiting = pending.current
    if (!waiting) return
    clearTimeout(waiting.timer)
    pending.current = null
    setRemoved(null)
    const { error } = await commitDelete(waiting.topic.id)
    if (error) {
      forgetRemoval(waiting.topic.id) // it's back on screen, so don't delete it later
      setTopics(prev => [...prev, waiting.topic])
      setProblem(`Couldn’t remove ${waiting.topic.name}: ${error.message}`)
    }
  }, [])

  useEffect(() => () => { commitRemoval() }, [commitRemoval])

  // Closing or reloading doesn't unmount, so send the delete on the way out.
  useEffect(() => {
    function leave() {
      const waiting = pending.current
      if (!waiting) return
      clearTimeout(waiting.timer)
      pending.current = null
      setRemoved(null)
      deleteOnExit(waiting.topic.id)
    }
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [])

  function handleDelete(topic) {
    commitRemoval()
    setProblem(null)
    setTopics(prev => prev.filter(t => t.id !== topic.id))
    holdRemoval(topic.id)
    pending.current = { topic, timer: setTimeout(commitRemoval, UNDO_MS) }
    setRemoved({ topic, category: categories.find(c => c.id === topic.category) })
  }

  async function handleUndo() {
    const { topic, category: folder } = removed
    clearTimeout(pending.current?.timer)
    pending.current = null
    forgetRemoval(topic.id)
    setRemoved(null)
    setTopics(prev => [...prev, topic])
    if (folder && !categories.some(c => c.id === folder.id)) {
      await attempt(() => restore(folder), `Couldn’t bring back the ${folder.label} folder`)
    }
  }

  // Runs a save and shows what went wrong if it fails.
  async function attempt(save, message) {
    setProblem(null)
    try {
      return await save()
    } catch (error) {
      setProblem(`${message}: ${error.message}`)
      return null
    }
  }

  async function handleUpdate(topic, change) {
    const apply = values => setTopics(prev => prev.map(t => (t.id === topic.id ? { ...t, ...values } : t)))
    apply(change)
    const { error } = await supabase.from('topics').update(change).eq('id', topic.id)
    if (error) {
      apply({ name: topic.name, paused: topic.paused })
      setProblem(`Couldn’t update ${topic.name}: ${error.message}`)
    }
  }

  // Resolves to the category id once the topic is saved, or null.
  function handleAdd(name, getCategory) {
    return attempt(async () => {
      const id = await getCategory()
      const { data, error } = await supabase.from('topics').insert({ name, category: id, paused: false }).select().single()
      if (error) throw new Error(error.message)
      setTopics(prev => [...prev, { ...data, total_facts: 0 }])
      return id
    }, `Couldn’t add ${name}`)
  }

  async function handleNewCategory(name, color) {
    const id = await attempt(() => add(name, color), 'Couldn’t make that folder')
    if (id) setCategory(id)
    return id
  }

  const backdrop = <Backdrop ground="topics" />
  if (loadError) return <>{backdrop}<Notice title="Couldn’t load your topics" onRetry={load}>{loadError}</Notice></>
  if (loading) return <>{backdrop}<Notice title="Getting your topics…" /></>

  // Topics whose category no longer has a folder still get one here.
  const known = categories.map(c => c.id)
  const folders = [...known, ...new Set(topics.map(t => t.category).filter(c => !known.includes(c)))]

  return (
    <main className="page">
      {backdrop}
      <h1 className="display lg">What are you curious about?</h1>
      <p className="lede">One of these turns into a fact on Telegram each day. Pause any you need a break from.</p>

      <div className="desk">
        <AddTopicForm category={category} onCategoryChange={setCategory} onAdd={handleAdd} nameRef={nameRef} />
        <SurpriseMe topics={topics} onAdd={handleAdd} />
      </div>

      {problem && <p className="problem" role="alert">{problem}</p>}

      <div className="categories">
        {folders.map(id => {
          const items = topics.filter(t => t.category === id).sort((a, b) => a.name.localeCompare(b.name))
          return (
            <section key={id} aria-label={labelOf(id)}>
              <h2 className="tab" style={{ background: colorOf(id) }}>{labelOf(id)}</h2>
              <ul className="topic-list" style={{ background: colorOf(id) }}>
                {items.map(topic => (
                  <TopicItem
                    key={topic.id}
                    topic={topic}
                    onPause={(t, paused) => handleUpdate(t, { paused })}
                    onRename={(t, name) => handleUpdate(t, { name })}
                    onDelete={handleDelete}
                  />
                ))}
                {items.length === 0 && (
                  <li className="empty-folder">
                    No topics in here yet
                    <span className="idea-actions">
                      <button className="btn-line" onClick={() => { setCategory(id); nameRef.current?.focus() }}>Add a topic</button>
                      {canEdit && <button className="btn-line quiet" onClick={() => attempt(() => remove(id), 'Couldn’t remove that folder')}>Remove folder</button>}
                    </span>
                  </li>
                )}
              </ul>
            </section>
          )
        })}
        {canEdit && <NewCategory onCreate={handleNewCategory} />}
      </div>

      {removed && (
        <div className="undo" role="status">
          <span>{removed.topic.name} removed</span>
          <button className="btn-line" onClick={handleUndo}>Undo</button>
        </div>
      )}
    </main>
  )
}
