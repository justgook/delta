#import "../template.typ": annotated, callout, hardware, label, muted, panel

#label[06 / HEATED BED SUPPORT]

= Prepare the bed mounts

Assemble all three supports before fitting them to the short aluminum profiles.

#v(6pt)

#grid(
  columns: (1.65fr, 1fr),
  column-gutter: 16pt,
  [
    #annotated(
      image("/reference/venture-delta/files/heated-bed/4.webp", width: 100%, alt: "Exploded view of a bed mount with a screw above each end and a T-nut below each end."),
      image("../assets/bed-mount-leaders.svg", width: 100%, alt: "Callout 1 points to the center support ball, 2 to a cap-head screw, and 3 to a drop-in T-nut."),
    )
    #text(9pt, fill: muted)[Exploded view · Micromake Venture Delta reference]
    #v(3pt)
    #panel[
      #grid(
        columns: (1.15fr, 1fr),
        column-gutter: 10pt,
        align: horizon,
        [
          #label[READY TO FIT]
          #v(4pt)
          The ball is seated above the mount. Both T-nuts are on the screws but still loose.
        ],
        image("/reference/venture-delta/files/heated-bed/5.webp", width: 100%, height: 56pt, fit: "cover", alt: "Assembled mount with the support ball on top and a loosely threaded T-nut at each end."),
      )
    ]
  ],
  [
    #hardware((
      ([Printed heated bed mount], [1]),
      ([M4 × 8 button-head screw], [1]),
      ([M4 threaded steel ball], [1]),
      ([M3 × 14 cap-head screws], [2]),
      ([Type 20 M3 drop-in T-nuts], [2]),
    ))
    #v(14pt)
    #label[ASSEMBLY]
    #v(7pt)
    #callout[1][Seat the ball.][Pass the M4 screw up through the center of the mount and tighten it into the ball.]
    #v(8pt)
    #callout[2][Insert the screws.][Pass an M3 × 14 screw through each end of the mount from above.]
    #v(8pt)
    #callout[3][Start the T-nuts.][Thread one onto each screw from below. Leave both loose so they can engage the profile slots.]
    #v(10pt)
    #text(10pt, fill: muted)[Do not overtighten screws against the printed mount.]
  ],
)
