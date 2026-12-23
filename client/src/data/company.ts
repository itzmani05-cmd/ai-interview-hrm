// About, mission, vision and values are quoted from bigwigstech.com.
export const ABOUT =
  'Bigwigs Technologies is a technology-driven company delivering AI Data Services, Generative AI solutions, enterprise software development, healthcare AI, and multilingual content services.'

export const MISSION =
  'Our mission is to leverage our expertise in composite products to deliver high quality services inspired by creativity and innovation. We dream to be the go-to BPO organization that tailors our services to match our client requirements in the most effective way.'

export const VISION =
  'Our vision is to become the standard of excellence in customer services and inspire other brands to do the same. We envision to provide the best services and use effective strategies to inspire and implement solutions to various business needs.'

export const VALUES = [
  { name: 'Innovation', text: 'We continuously explore better ideas and emerging technologies.' },
  { name: 'Integrity', text: 'We build relationships through transparency, trust, and accountability.' },
  { name: 'Excellence', text: 'We are committed to delivering quality in everything we do.' },
]

/** Keyed by job title. A job without an entry shows just its description. */
export const RESPONSIBILITIES: Record<string, string[]> = {
  'Data Annotation': [
    'Label and annotate images according to the project guidelines.',
    'Draw accurate bounding boxes and classify objects.',
    'Check your own work and correct mistakes before submitting.',
    'Report unclear or damaged data instead of guessing.',
    'Meet daily accuracy and productivity targets.',
  ],
  'Medical Billing': [
    'Prepare and submit insurance claims accurately.',
    'Verify patient insurance and eligibility details.',
    'Post payments and reconcile accounts.',
    'Follow up on denied or unpaid claims.',
    'Keep patient information confidential.',
  ],
}
