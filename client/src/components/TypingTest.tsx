import { FileText, Keyboard } from 'lucide-react'
import { Panel } from './kit'

interface Props {
  passage: string
  value: string
  onChange: (text: string) => void
}

/** Copy-the-passage typing test. The score shown to HR is computed by the server. */
export default function TypingTest({ passage, value, onChange }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-5 md:px-7">
      <Panel icon={FileText} title="Passage" subtitle="Type this text exactly as shown.">
        <p
          aria-label="Passage to type"
          className="max-h-56 overflow-y-auto text-base leading-8 text-on-surface select-none"
          onCopy={(e) => e.preventDefault()}
        >
          {passage}
        </p>
      </Panel>
      <Panel
        icon={Keyboard}
        title="Your typing"
        meta={<span className="tabular-nums">{`${value.length} / ${passage.length} characters`}</span>}
        className="flex-1"
      >
        <textarea
          aria-label="Type the passage here"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          maxLength={6000}
          rows={7}
          placeholder="Start typing the passage here"
          className="ui-field w-full flex-1 resize-none px-4 py-3 text-base leading-8 text-on-surface outline-none"
        />
      </Panel>
    </main>
  )
}
