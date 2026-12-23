interface Props {
  passage: string
  value: string
  onChange: (text: string) => void
}

/** Copy-the-passage typing test. The score shown to HR is computed by the server. */
export default function TypingTest({ passage, value, onChange }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-5 py-6">
      <p
        aria-label="Passage to type"
        className="max-h-64 select-none overflow-y-auto rounded-xl border border-border-base bg-surface-container-lowest p-6 text-base leading-8 text-on-surface"
        onCopy={(e) => e.preventDefault()}
      >
        {passage}
      </p>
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
        rows={9}
        placeholder="Start typing the passage here"
        className="w-full resize-none rounded-xl border border-border-base bg-surface-container-lowest p-6 text-base leading-8 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
    </main>
  )
}
