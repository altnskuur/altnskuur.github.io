---
technical: false
personal: true
date: 2026-12-13
edited: 2026-12-13T20:20:00.000Z
notion: 435945c9dc4381ceae08fba2a125f64e
source: "Summary"
people: ["Uğur Altınışık", "Claude"]
---
# Core OS: How I Built My Personal Operating System

**TL;DR:** I didn't adopt one productivity method. I took the parts that worked for me from five of them (PARA, GTD, Shape Up, Linear and Personal Kanban), added a few rules of my own, and turned the result into a small personal operating system in Notion. I call it **Core OS**: *one door in, sort on Friday, work in bounded cycles, turn every finish into knowledge.*

---

## Why I needed one

I work on embedded and systems projects, I teach myself new topics on the side, and I am preparing for a master's degree. For three years my Notion grew organically: projects, tasks, notes and reading lists, each with its own logic. It worked until it didn't. Tasks had no clear owner, projects never really ended, and notes piled up without ever becoming something I could reuse.

So I sat down (with Claude as a sparring partner) and asked a simple question: *what do the well-known methods actually get right, and which of those ideas fit one person who builds things and learns things?*

## The five methods I borrowed from

### PARA (Tiago Forte)

PARA sorts everything into four buckets: **Projects** (work with an end), **Areas** (responsibilities that never end), **Resources** (topics of interest, reference) and **Archive** (anything inactive).

- **What I took:** the skeleton. The split between *projects* and *areas* was the single most useful idea. "English" is not a project; "take the TOEFL exam" is.
- **What I left:** a separate Resources tree. My distilled notes live in one Knowledge base instead.

### GTD (David Allen)

Getting Things Done says: get everything out of your head into one trusted inbox, then process it. Every project has a single *next action*, and a weekly review keeps the system alive.

- **What I took:** the single inbox, the next action, the weekly review, and the "someday/maybe" list.
- **What I left:** context lists (@home, @office). For one person working mostly at one desk, they were overhead.

### Shape Up (Basecamp)

Shape Up flips estimation around. Instead of asking *how long will this take?*, you ask *how much time is this worth to me?* That is the **appetite**. Work happens in fixed **cycles**, and when time runs out there is no automatic extension (the *circuit breaker*).

- **What I took:** appetite, cycles and the circuit breaker. This is what finally gave my projects an end.
- **What I left:** pitches and betting tables. They are built for teams.

### Linear's method

Linear organizes work as initiative → project → issue. Every project has a short, checkable goal and a regular health update (on track / at risk / off track).

- **What I took:** the hierarchy (Area → Project → Task), the one-sentence **Outcome**, and the idea of project **health**.
- **What I left:** manual status updates. I let a formula do it (more on that below).

### Personal Kanban (Jim Benson)

Two rules: make work visible, and limit work in progress.

- **What I took:** boards, and a hard WIP limit: **at most 3 projects in progress** at any time.

## What I added myself

Borrowing is the easy part. These are the pieces that make the system mine:

1. **The front door needs no owner.** Every thought, bug, link or lesson enters a single *Feed* without any decision. A task, however, must always have exactly one owner: a project or an area. If I can't name the owner yet, it isn't a task yet.
2. **Five questions on Friday.** Each Feed entry is sorted by asking, in order: is it a never-ending responsibility (Area)? a few concrete steps with an owner (Task)? just something that happened (stays in Feed)? knowledge I'll still use in a year (Knowledge)? weeks of work with an output (Project)?
3. **A health signal that talks.** Instead of picking "at risk" by hand, a formula tells me what is wrong, in plain words: *"🟡 At risk · No review for 18 days · 2 overdue tasks."*
4. **Done means knowledge.** A project isn't closed until at least one Knowledge page came out of it. A *Closure* field lists what is still missing.
5. **Automatic project codes.** Each project gets a permanent code from its area letter, start year and start order (e.g. `W-2607`). The same code names its folders everywhere.
6. **A rhythm with breathing room.** Four working days plus one sum-up day every week; three weeks plus one consolidation week every month; and at each quarter end, a week to look back, choose the next cycle's projects, and rest.
7. **Publishing as the last step.** Whatever is shareable flows automatically from Notion to my website: short notes like this one, longer Knowledge pages, and (soon) a showroom of personal projects. Work projects never leave Notion.

## How it fits together

| Layer | Where | Borrowed from |
|---|---|---|
| Capture | Feed (one door, no owner) | GTD |
| Sort | Five questions every Friday | GTD + my own |
| Structure | Areas → Projects → Tasks | PARA + Linear |
| Commit | Appetite, Cycle, max 3 in progress | Shape Up + Kanban |
| Track | Upcoming list, Health, Next Action | GTD + Linear |
| Close | Closure: done = a Knowledge page | my own |
| Share | Feed → TIL, Knowledge → library, Core → showroom | my own |

A typical week: every morning I open one list (overdue, today, this week, this month, someday). Anything new goes to the Feed without thinking. On Friday I spend about an hour sorting the Feed and reviewing each active project, then use the rest of the day to consolidate what I learned.

## The rules on one card

- One door in. Decide on Friday, not in the moment.
- Every task has one owner; inputs don't need one.
- At most three projects in progress.
- Appetite is a limit, not a guess. When it runs out, decide: close, reshape or drop.
- Every finished project leaves knowledge behind.
- Don't skip Friday.

## Why "Core OS"

The projects database in my workspace has always been called *the Core*. This is the operating system around it: a small set of processes that decide what runs, for how long, and what gets saved when it ends.

---

*Written by Uğur Altınışık with Claude, December 2026.*
