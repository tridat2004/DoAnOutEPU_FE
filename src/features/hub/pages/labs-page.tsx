export function LabsPage() {
  const items = [
    {
      title: 'AI card suggestions',
      description: 'AI-powered card content suggestions and task summaries.',
    },
    {
      title: 'Smart timeline',
      description: 'Auto-group tasks by priority and deadline.',
    },
    {
      title: 'Board insights',
      description: 'Analyze board health and work bottlenecks.',
    },
  ]

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-5xl font-semibold tracking-tight text-slate-900">Labs</h1>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">
          Experimental feature area. This phase is UI mockup, will integrate AI summary,
          AI risk, smart board actions later.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="text-xl font-semibold text-slate-900">{item.title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p>
            <button className="mt-5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Enable experiment
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
