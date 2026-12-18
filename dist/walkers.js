(() => {
  const ink = '#171916', paper = '#f1efe6'
  window.walker = function (g, kind, x, y, dir, phase, motion, t, look) {
    const mom = kind === 'mom', {sin, cos, PI} = Math
    const coat = mom ? ink : paper, trim = mom ? paper : ink
    function path(d, fill = ink, stroke, w = 1) {
      const p = new Path2D(d)
      if (fill) { g.fillStyle = fill; g.fill(p) }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(p) }
    }
    const line = (d, color = trim, width) => path(d, null, color, width)
    const swing = motion * cos(phase)
    const bob = motion * cos(2 * phase) * (mom ? 1.9 : 1.3)
    const breath = sin(t * 2.6 + (mom ? 0 : 2)) * .7
    const hip = (mom ? 80 : 47) - bob
    g.save()
    g.translate(x, y)
    g.scale(dir, 1)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    function leg(side) {
      const a = phase + (side < 0 ? PI : 0)
      const lift = Math.max(0, -sin(a)) ** 2 * motion
      const dx = side * 5 * (1 - motion) + (mom ? 24 : 15) * cos(a) * motion
      const dy = -8 - lift * (mom ? 14 : 10)
      const knee = dx * .5 + (mom ? 12 : 8) * lift + 2
      const mid = (dy - hip) / 2
      const shade = side < 0 ? '#40413e' : ink
      path(`M-9 ${-hip} L${knee-7} ${mid} L${dx-5} ${dy+2} h10 L${knee+7} ${mid} L9 ${-hip}Z`, shade)
      g.save()
      g.translate(dx, dy)
      g.rotate(lift * .45)
      path(mom ? 'M-6 -9H5L6 0Q18 2 15 7L2 8L0 6L-1 8H-7Z' :
        'M-7 -10H7L6 0Q16 1 14 8H-8Z', shade)
      line(mom ? 'M-5 -8l9 1' : 'M-6 -8H6M-6 5H13', paper, .8)
      g.restore()
    }
    leg(-1)
    leg(1)
    g.translate(0, -hip)
    g.scale(1, 1 - breath / 65)
    function arm(side) {
      g.save()
      g.translate(side > 0 ? -3 : 6, mom ? -56 : -34)
      g.rotate(side * swing * .5 + (mom ? -.04 : -.14))
      if (!mom) g.scale(.75, .69)
      path('M-5 48L-4 60Q0 67 5 62L7 55L4 48Z', paper, ink, 1.4)
      path('M-8 0Q-7 -10 2 -8Q9 -7 8 5L5 26L8 52L-7 53L-10 28Z', coat, side < 0 || !mom ? ink : null, 1.6)
      if (side > 0) {
        line('M6 4L4 26L7 51M-6 48L6 47M-8 30L-3 27')
        if (mom) {
          g.translate(0, 61)
          g.rotate(-swing * .71)
          path('M-11 22L-25 -14L-20 -12L-12 9L-18 -20L-13 -15L-9 2L-7 -10L-5 -7L-7 25Z', ink, paper, .8)
          path('M-14 13L-4 -1H4L15 14L19 44L13 47L-14 46L-18 41ZM-8 13H9L2 3H-2Z', paper, ink, 1.5)
          line('M-13 15L-8 24M12 17L9 31M-14 41L-9 39L-11 32', ink)
        }
      }
      g.restore()
    }
    arm(-1)
    if (mom) {
      path('M-5 -78L5 -78L9 -63Q23 -43 15 -39L11 -26L27 22L-31 24L-15 -28L-16 -53Q-16 -63 -5 -67Z')
      line('M-17 -26L12 -28M-17 -23L12 -25M9 -24L18 16M-16 19L-10 0')
      path('M-14 -68L7 -69L12 -63L7 -57L-13 -62Z M-12 -65Q-22 -54 -38 -58L-31 -51Q-18 -51 -9 -62Z', paper, ink, 1.3)
      line('M-9 -65L7 -62', ink)
    } else {
      path('M-9 -49L8 -49L18 -34L16 -16L23 8L-23 10L-17 -20L-19 -35Z', paper, ink, 2)
      line('M11 -40L16 5M-20 5L20 3M8 -11L12 -9')
      path('M-14 -34Q-35 -38 -33 -19L-32 -4Q-30 0 -15 -2L-9 -25Q0 -45 8 -30L4 -37Q-4 -44 -14 -34Z')
      line('M-31 -20L-23 -21L-23 -9M-19 -28L-17 -8', paper)
      path('M-5 -49Q-24 -53 -25 -38L-8 -34L6 -39L13 -46Z', paper, ink, 2)
      line('M-21 -42L-10 -39L0 -43')
    }
    arm(1)
    g.translate(3, mom ? -68 : -46)
    g.rotate((look ? (mom ? .16 : -.36) : .05) + .035 * swing)
    // Her bag, feet and face all turn together at the hips.
    if (!mom) g.scale(1.13, 1.06)
    path('M-8 -2L-12 -17Q-7 -32 9 -24L11 -15L15 -10L12 -9L11 -3Q10 0 4 -1L2 2Z', paper, ink, 1.6)
    if (mom) {
      path('M-8 -1Q-17 -6 -15 -20C-28 -16 -28 -36 -16 -34Q-10 -34 -9 -29Q5 -35 12 -23L11 -19L6 -23Q3 -16 -4 -13L-2 -10Q-9 -14 -5 -6Z')
      line('M-14 -25L-10 -28M-11 -17Q-6 -17 -1 -23', paper, .8)
    } else {
      path('M-8 0L-13 -4L-18 -3L-15 -10L-22 -11L-16 -16L-22 -20L-12 -21L-15 -27L-5 -25Q3 -33 12 -25L16 -21L10 -20L8 -15L5 -20L1 -13L-2 -16L-5 -9Q-10 -12 -6 -5Z')
      line('M-13 -19L-8 -20L-5 -23', paper)
    }
    line('M7 -14L9 -14', ink, 1.8)
    g.restore()
  }
})()
