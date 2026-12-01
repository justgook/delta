#let accent = rgb("#ac301f")
#let ink = rgb("#202a32")
#let muted = rgb("#56616a")
#let rule = rgb("#d4dbe0")
#let blue = rgb("#24578a")

#let label(body) = text(9pt, weight: "bold", tracking: 0.75pt, fill: accent, body)

#let manual(body) = {
  set document(title: "Raven Delta — Assembly manual prototype")
  set text(font: sys.inputs.at("manual-font", default: "Arial"), lang: "en", size: 11pt, fill: ink)
  set par(leading: 0.5em)
  set page(
    paper: "a4",
    flipped: true,
    margin: (x: 16mm, top: 21mm, bottom: 19mm),
    header: [
      #label[RAVEN DELTA] #h(1fr)
      #text(9pt, fill: muted)[ASSEMBLY MANUAL / LAYOUT PROTOTYPE]
    ],
    footer: context [
      #line(length: 100%, stroke: 0.65pt + rule)
      #text(9pt, fill: muted)[VENTURE DELTA REFERENCE · NOT VERIFIED FOR RAVEN DELTA]
      #h(1fr) #text(9pt, fill: muted, counter(page).display("01"))
    ],
  )
  show heading.where(level: 1): set text(size: 27pt, weight: "bold")
  show heading.where(level: 1): set block(above: 9pt, below: 7pt)
  body
}

#let panel(body) = block(
  width: 100%,
  inset: 12pt,
  fill: rgb("#f4f6f8"),
  radius: 3pt,
  body,
)

#let hardware(parts) = panel[
  #label[PARTS / PER MOUNT]
  #v(6pt)
  #grid(
    columns: (1fr, auto),
    row-gutter: 4pt,
    column-gutter: 8pt,
    ..parts.map(((name, qty)) => (name, strong(qty))).flatten(),
  )
]

#let callout(number, title, body) = grid(
  columns: (16pt, 1fr),
  column-gutter: 7pt,
  // Center the badge on the first line, not the full wrapped step.
  align(center + top, move(dy: -4pt, circle(
    radius: 8pt,
    fill: blue,
    inset: 0pt,
    align(center + horizon, text(
      9pt, fill: white, weight: "bold",
      top-edge: "bounds", bottom-edge: "bounds", number,
    )),
  ))),
  [*#title* #body],
)

// The transparent leader SVG and render must share the same aspect ratio.
#let annotated(render, leaders) = block(
  width: 100%,
  stroke: 0.65pt + rule,
  clip: true,
  [
    #place(top + left, leaders)
    #render
  ],
)
