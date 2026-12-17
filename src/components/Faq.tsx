import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

import { FAQ_ITEMS } from '../data/faq'
import SectionHeader from './SectionHeader'

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" className="scroll-mt-20">
      <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <SectionHeader
          centered
          eyebrow="Questions fréquentes"
          title="Tout ce que vous voulez savoir"
        />

        <div className="mt-8 divide-y divide-bark rounded-card bg-card px-5 shadow-soft ring-1 ring-bark sm:px-7">
          {FAQ_ITEMS.map((item, index) => (
            <div key={item.question}>
              <button
                type="button"
                onClick={() => setOpen(open === index ? null : index)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left"
                aria-expanded={open === index}
                aria-controls={`faq-reponse-${index}`}
                id={`faq-question-${index}`}
              >
                <span className="font-display font-bold text-espresso">
                  {item.question}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-5 w-5 shrink-0 text-hazel transition-transform duration-200 ${
                    open === index ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {open === index && (
                <p
                  id={`faq-reponse-${index}`}
                  role="region"
                  aria-labelledby={`faq-question-${index}`}
                  className="pb-4 text-sm leading-6 text-cacao"
                >
                  {item.answer}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
