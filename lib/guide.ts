export const GUIDE_ACTIVITY_PREFIX = 'guide:'

export type WorkStatus = 'not_started' | 'in_progress' | 'done'
export type DecisionKind = 'forego' | 'dismiss' | 'delay' | 'opened'
export type CardDisplay = WorkStatus | 'forego' | 'dismissed' | 'delayed'

export type CardDecision = {
  kind: DecisionKind
  until?: string
}

export type GuideCard = {
  name: string
  href: string
  track: 'record' | 'review'
  status: WorkStatus
  action: string
  doneAction: string
  note: string
}

export type CardGuideView = {
  display: CardDisplay
  action: string
  note: string
  href: string
  track: 'record' | 'review'
  until?: string
  parked: boolean
}

export type NextStepModel = {
  key: string
  eyebrow: string
  title: string
  detail: string
  action: string
  href: string
  tone: 'required' | 'record' | 'worth' | 'review' | 'clear'
  openCount: number
  parkedCount: number
}

type TaskLike = {
  id: string
  task_text: string
  urgency: string
  link_to?: string | null
  sort_order?: number
}

const CARD_DEFS: {
  name: string
  href: string
  track: 'record' | 'review'
  action: string
  doneAction: string
  note: string
  progressNote?: string
}[] = [
  { name: 'Equipment & Safety', href: '/dashboard/equipment', track: 'record', action: 'Add machines', doneAction: 'Review machines', note: 'Add each x-ray machine. The other equipment tools use this list.' },
  { name: 'X-ray Operators', href: '/dashboard/operators', track: 'record', action: 'Add operators', doneAction: 'Review operators', note: 'Add the people who take x-rays, along with their credentials.' },
  { name: 'Document Repository', href: '/dashboard/documents', track: 'record', action: 'Upload a document', doneAction: 'Review documents', note: 'Upload the registration or assembly form. Inspectors ask for it first.' },
  { name: 'RSP Builder', href: '/dashboard/rsp', track: 'record', action: 'Start the program', doneAction: 'Review the program', note: 'Start the radiation protection program. You can finish the sections in any order.' },
  { name: 'Equipment QA', href: '/dashboard/equipment-qa', track: 'record', action: 'Add QA steps', doneAction: 'Review QA', note: 'Add the quality-control steps for the machines on file.' },
  { name: 'Compliance Calendar', href: '/dashboard/calendar', track: 'record', action: 'Add dates', doneAction: 'Review the calendar', note: 'Put renewal and inspection dates on the calendar.' },
  { name: 'Keys to Success', href: '/dashboard/keys', track: 'record', action: 'Open the checklist', doneAction: 'Review the checklist', note: 'Work through Keys to Success. The steps can be done in any order.', progressNote: 'Keep going through Keys to Success.' },
  { name: 'Technique Charts', href: '/dashboard/technique-charts', track: 'record', action: 'Open the chart', doneAction: 'Review the chart', note: 'Open the technique chart and keep a copy for the room.' },
  { name: 'State Compliance Guide', href: '/dashboard/guide', track: 'review', action: 'Review the guide', doneAction: 'Open the guide', note: 'Read the requirements for this state. It stays available after you open it.' },
  { name: 'State Documents', href: '/dashboard/stateforms', track: 'review', action: 'Open state documents', doneAction: 'Open state documents', note: 'See the official forms for this state, even if you do not need one today.' },
  { name: 'Inspector Report', href: '/dashboard/report', track: 'review', action: 'Open the report', doneAction: 'Open the report', note: 'Look at the inspection summary so you know what it will show.' },
  { name: 'Video Training', href: '/dashboard/training', track: 'review', action: 'Watch a lesson', doneAction: 'Open training', note: 'A short lesson helps the staff, whether or not the state requires it.' },
  { name: 'AI Assistant', href: '/dashboard/ai', track: 'review', action: 'Ask a question', doneAction: 'Open the assistant', note: 'Ask a question about this clinic’s state and equipment.' },
  { name: 'Preferred Partners', href: '/dashboard/partners', track: 'review', action: 'See partners', doneAction: 'Open partners', note: 'See storage, reading, and equipment partners when you want them.' },
  { name: 'Account Settings', href: '/dashboard/settings', track: 'review', action: 'Review settings', doneAction: 'Open settings', note: 'Confirm the facility name, state, and dealer contact.' },
]

export function buildGuideCards(input: {
  equipmentCount: number
  qaCount: number
  operatorCount: number
  docCount: number
  rspCount: number
  calendarCount: number
  ktsCompleted: number
  ktsTotal: number
  techniqueAccessed: boolean
}): GuideCard[] {
  const ktsPct = input.ktsTotal > 0 ? Math.round((input.ktsCompleted / input.ktsTotal) * 100) : 0
  const statusOf = (name: string): WorkStatus => {
    if (name === 'Equipment & Safety') return input.equipmentCount > 0 ? 'done' : 'not_started'
    if (name === 'X-ray Operators') return input.operatorCount > 0 ? 'done' : 'not_started'
    if (name === 'Document Repository') return input.docCount > 0 ? 'done' : 'not_started'
    if (name === 'RSP Builder') return input.rspCount > 0 ? 'done' : 'not_started'
    if (name === 'Equipment QA') return input.qaCount > 0 ? 'done' : 'not_started'
    if (name === 'Compliance Calendar') return input.calendarCount > 0 ? 'done' : 'not_started'
    if (name === 'Technique Charts') return input.techniqueAccessed ? 'done' : 'not_started'
    if (name === 'Keys to Success') {
      if (ktsPct >= 100) return 'done'
      if (input.ktsCompleted > 0) return 'in_progress'
      return 'not_started'
    }
    return 'not_started'
  }

  return CARD_DEFS.map(card => {
    const status = statusOf(card.name)
    let note = card.note
    if (card.name === 'Keys to Success' && status === 'in_progress') {
      note = `${card.progressNote} ${input.ktsCompleted} of ${input.ktsTotal} steps are checked.`
    }
    if (card.name === 'Equipment QA' && input.equipmentCount === 0) {
      note = 'Add quality-control steps for each machine. You can add the machines first, or open QA anyway.'
    }
    return {
      name: card.name,
      href: card.href,
      track: card.track,
      status,
      action: card.action,
      doneAction: card.doneAction,
      note,
    }
  })
}

export function parseDecisions(rows: { activity_type: string; period: string }[]): Record<string, CardDecision> {
  const grouped: Record<string, string[]> = {}
  for (const row of rows) {
    if (!row.activity_type?.startsWith(GUIDE_ACTIVITY_PREFIX)) continue
    const name = row.activity_type.slice(GUIDE_ACTIVITY_PREFIX.length)
    grouped[name] = grouped[name] || []
    grouped[name].push(row.period)
  }
  const decisions: Record<string, CardDecision> = {}
  for (const [name, periods] of Object.entries(grouped)) {
    if (periods.includes('forego')) decisions[name] = { kind: 'forego' }
    else if (periods.includes('dismiss')) decisions[name] = { kind: 'dismiss' }
    else {
      const delay = periods.find(period => period.startsWith('delay:'))
      if (delay) decisions[name] = { kind: 'delay', until: delay.slice('delay:'.length) }
      else if (periods.includes('opened')) decisions[name] = { kind: 'opened' }
    }
  }
  return decisions
}

export function presentCard(card: GuideCard, decision: CardDecision | undefined, today: string): CardGuideView {
  let display: CardDisplay = card.status
  let parked = false
  let until = decision?.until

  if (card.track === 'review' && decision?.kind === 'opened') display = 'done'

  if (card.status !== 'done' && display !== 'done') {
    if (decision?.kind === 'forego') {
      display = 'forego'
      parked = true
    } else if (decision?.kind === 'dismiss') {
      display = 'dismissed'
      parked = true
    } else if (decision?.kind === 'delay' && decision.until && decision.until > today) {
      display = 'delayed'
      parked = true
    }
  }

  const action = display === 'done' ? card.doneAction : card.action
  return { display, action, note: card.note, href: card.href, track: card.track, until, parked }
}

export function pickNextStep(input: {
  requiredTasks: TaskLike[]
  cards: GuideCard[]
  views: Record<string, CardGuideView>
  completedIds: string[]
}): NextStepModel {
  const doneIds = new Set(input.completedIds)
  const openRequired = input.requiredTasks.filter(task => !doneIds.has(task.id))
  const openCards = input.cards.filter(card => {
    const view = input.views[card.name]
    return view && !view.parked && view.display !== 'done'
  })
  const parkedCount = input.cards.filter(card => input.views[card.name]?.parked).length
  const openCount = openRequired.length + openCards.length

  const nextRequired = openRequired.find(task => task.urgency === 'Immediate') || openRequired.find(task => task.urgency === 'Ongoing')
  if (nextRequired) {
    return {
      key: `task:${nextRequired.id}`,
      eyebrow: `${openCount} still open`,
      title: nextRequired.task_text,
      detail: 'Required for your state. Check it off when it is done. You can work on any other section in the meantime.',
      action: nextRequired.link_to ? 'Open this item' : 'Go to the checklist',
      href: nextRequired.link_to || '#required-actions',
      tone: 'required',
      openCount,
      parkedCount,
    }
  }

  const recordCard = openCards.find(card => card.track === 'record')
  if (recordCard) {
    const view = input.views[recordCard.name]
    return {
      key: `card:${recordCard.name}`,
      eyebrow: `${openCount} still open`,
      title: recordCard.name,
      detail: `${view.note} You can do this later and pick another card. It stays here until it is finished or you set it aside.`,
      action: view.action,
      href: view.href,
      tone: 'record',
      openCount,
      parkedCount,
    }
  }

  const reviewCard = openCards.find(card => card.track === 'review')
  if (reviewCard) {
    const view = input.views[reviewCard.name]
    return {
      key: `card:${reviewCard.name}`,
      eyebrow: `${openCount} still open`,
      title: reviewCard.name,
      detail: `${view.note} Opening it counts as addressed. You can also set it aside.`,
      action: view.action,
      href: view.href,
      tone: 'review',
      openCount,
      parkedCount,
    }
  }

  const soonest = input.cards
    .map(card => input.views[card.name]?.until)
    .filter((until): until is string => Boolean(until))
    .sort()[0]

  return {
    key: 'clear',
    eyebrow: 'Caught up',
    title: parkedCount > 0 ? 'Nothing is waiting right now' : 'Every section has been addressed',
    detail: parkedCount > 0
      ? `${parkedCount} section${parkedCount === 1 ? ' is' : 's are'} set aside${soonest ? ` or waiting until ${soonest}` : ''}. Open any card to bring it back. The inspection score still follows only the required checklist.`
      : 'The required checklist and the clinic sections are complete. Every card stays available.',
    action: 'Review the checklist',
    href: '#required-actions',
    tone: 'clear',
    openCount: 0,
    parkedCount,
  }
}

export function isGuideCard(name: string) {
  return CARD_DEFS.some(card => card.name === name)
}
