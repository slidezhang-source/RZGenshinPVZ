// 从 rules.js + assets/角色动作清单.json + poseatlas.js + scripts/summary-data.cjs
// 生成现行角色与怪物汇总页（docs/catalog/风起地-角色汇总.html）并同步动作预览页（docs/catalog/角色动作预览.html）。
// 零 base64 内嵌图，全部直接引用仓库内现行资源，重复运行输出字节完全确定。
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const data = require('./catalog-data.cjs')
const sd = require('./summary-data.cjs')

const root = path.resolve(__dirname, '..')
const { heroes, monsters, frameCount } = data.validate()
const rules = data.rules
const files = {
  preview: path.join(root, 'docs/catalog/角色动作预览.html'),
  summary: path.join(root, 'docs/catalog/风起地-角色汇总.html')
}

const esc = s => String(s ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')

function loadPortraitAtlas() {
  const src = fs.readFileSync(path.join(root, 'poseatlas.js'), 'utf8')
  const ctx = {}
  vm.runInNewContext(src + ';this.poseAtlas=poseAtlas', ctx)
  return ctx.poseAtlas.portraits
}

function loadSumeruEnemyFrames() {
  const src = fs.readFileSync(path.join(root, 'scene.js'), 'utf8')
  const out = {}
  for (const m of src.matchAll(/(\w+):\{sheet:'sumeruMobs',frames:(\[\[\d+,\d+,\d+,\d+\],\[\d+,\d+,\d+,\d+\]\])/g)) {
    out[m[1]] = JSON.parse(m[2])
  }
  return out
}

function pageExisting(relPaths) {
  for (const p of relPaths) if (fs.existsSync(path.join(root, p))) return p
  throw new Error('找不到图像：' + relPaths.join(' / '))
}

function weaponLabel(w) {
  if (!w) return '无'
  return sd.WEAPON[w] || w
}

function formatPace(sc) {
  if (!Array.isArray(sc)) return String(sc ?? '—')
  return sc[0] === sc[1] ? String(sc[0]) : sc[0] + '～' + sc[1]
}

function isAntiAirHero(id, kind, r) {
  if (kind === '守护') return true
  if (r.weapon === 'bow' || r.weapon === 'catalyst' || r.antiAir) return true
  return /可对空|含对空|均能对空|均可对空/.test(r.description || '')
}

function buildAllHeroes() {
  const portraits = loadPortraitAtlas()
  const byId = new Map(data.manifest.roster.map(r => [r.id, r]))
  const all = [...heroes.items, ...heroes.archived]
  return all.map(h => {
    const r = rules.heroes[h.id] || rules.guardians[h.id]
    if (!r) throw new Error('rules.js 缺少角色定义：' + h.id)
    const art = byId.get(h.id)
    const isGuard = h.kind === '守护'
    const isArchived = h.kind === '留档'
    const fallback = !r.description ? sd.earlyHeroText(h.id, r) : { title: r.title || '技能机制', description: r.description }
    const elKey = r.element || ''
    const el = elKey ? (sd.EL[elKey] || elKey) : '无元素'
    const tags = Array.isArray(r.tags) ? r.tags.slice() : []
    const antiAir = isAntiAirHero(h.id, h.kind, r)
    const limit = isGuard
      ? (r.uses === Infinity ? '无限次' : '每路 ' + r.uses + ' 次')
      : (r.limit === undefined ? '不限' : '全场 ' + r.limit + ' 名')
    const pBox = portraits.frames[h.id] || null
    const frames = art.frames.map(f => ({ action: f.action, file: f.file }))
    const cost = isGuard ? '免费' : String(r.price)
    const cd = r.cooldown ? r.cooldown + ' 秒' : '—'
    const hp = isGuard ? '—' : String(r.hp)
    const notes = sd.HERO_NOTES[h.id] || {}
    return {
      id: h.id,
      name: h.name,
      region: h.region,
      regionName: h.regionName,
      kind: isGuard ? '守护' : (isArchived ? '留档' : '部署'),
      status: isArchived ? 'archived' : 'current',
      code: isArchived ? '留档' : h.code,
      origCode: h.origCode || null,
      order: h.order || null,
      elKey,
      el,
      color: r.color || sd.EL_COLOR[elKey] || '#6b7a85',
      weaponKey: r.weapon || null,
      weapon: weaponLabel(r.weapon),
      role: sd.ROLE[h.id] || '',
      title: fallback.title,
      description: fallback.description,
      cost,
      cd,
      hp,
      limit,
      tags,
      antiAir,
      uses: isGuard ? (r.uses === Infinity ? null : r.uses) : undefined,
      portrait: pBox ? pBox.slice(0, 4) : null,
      portraitFallback: '../../assets/' + frames[0].file,
      frames,
      notes
    }
  })
}

function buildHeroDetailLegacy(h) {
  const r = rules.heroes[h.id] || rules.guardians[h.id]
  return {
    id: h.id,
    name: h.name,
    el: h.el,
    role: h.role,
    title: h.title,
    weapon: h.weapon,
    cost: r.price,
    hp: r.hp,
    cd: r.cooldown,
    limit: r.limit === undefined ? '不限' : String(r.limit),
    level: h.code,
    kind: h.status === 'archived' ? '留档' : h.kind,
    regionName: h.regionName,
    description: h.description,
    frames: h.frames,
    note: h.notes.note || (h.code + ' 起可用，数值与机制取自 rules.js。')
  }
}

function fontaineMonsters() {
  return monsters.filter(m => m.chapter === 5)
    .sort((a, b) => Number(a.stage.split('-')[1] || 0) - Number(b.stage.split('-')[1] || 0) || a.id.localeCompare(b.id))
    .map(m => {
    const e = rules.enemies[m.id], name = m.name
    const dir = fs.existsSync(path.join(root, 'assets/source/enemies/fontaine'))
      ? 'assets/source/enemies/fontaine'
      : '枫丹怪物设计/姿态'
    const atk = pageExisting([dir + '/' + name + '_出招.png'])
    const move = [dir + '/' + name + '_行进.png', dir + '/' + name + '_悬停.png']
      .find(p => fs.existsSync(path.join(root, p)))
    if (!move) throw new Error('找不到怪物第二帧：' + name)
    const detail = e.cast !== undefined
      ? `蓄力 ${e.cast} 秒，冷却 ${e.cd} 秒，每只最多 ${e.uses ?? '—'} 次。`
      : '被动技能，无蓄力与冷却。'
    return {
      id: m.id, name, family: m.family, stage: m.stage, chapter: 5, chapters: ['5'], mode: m.mode,
      hp: e.hp, armor: e.armor, dps: e.dps, pace: formatPace(e.secondsPerCell),
      skill: e.skill, rule: e.description,
      weak: sd.FONTAINE_WEAK[m.id] || '对照技能描述选择击退、打断或护盾。',
      detail, role: m.family, color: sd.FONTAINE_COLORS[m.family] || '#53799c',
      images: ['../../' + move, '../../' + atk],
      counters: {}, sign: e.sign || '', cast: e.cast, cd: e.cd, uses: e.uses, air: !!e.air
    }
  })
}

function natlanMonsters() {
  return monsters.filter(m => m.chapter === 6)
    .sort((a, b) => Number(a.stage.split('-')[1] || 0) - Number(b.stage.split('-')[1] || 0) || a.id.localeCompare(b.id))
    .map(m => {
    const e = rules.enemies[m.id], el = rules.elements[e.immuneElement]
    return {
      id: m.id, name: m.name, family: m.family, stage: m.stage, chapter: 6, chapters: ['6'], mode: m.mode,
      summonedBy: m.summonedBy,
      hp: e.hp, armor: e.armor, dps: e.dps, pace: formatPace(e.secondsPerCell),
      skill: e.skill,
      rule: (el ? '免疫' + el.name + '伤和' + el.name + '附着。' : '') + e.description,
      weak: e.counter,
      detail: e.ward ? '深渊护盾 ' + e.ward.amount + ' 点，破盾当击免伤。' : '蓄力 ' + e.cast + ' 秒，' + (e.cd ? '冷却 ' + e.cd + ' 秒，最多 ' + e.uses + ' 次。' : '仅一次。'),
      ward: e.ward ? '深渊' + e.ward.amount : undefined,
      sheet: rules.natlanArt[m.id].sheet,
      frames: rules.natlanArt[m.id].frames,
      role: m.family, color: el?.color || '#a64b26',
      counters: {}, sign: e.sign || '', air: !!e.air
    }
  })
}

function buildAllMonsters() {
  const sumeruFrames = loadSumeruEnemyFrames()
  const ftById = new Map(fontaineMonsters().map(m => [m.id, m]))
  const ntById = new Map(natlanMonsters().map(m => [m.id, m]))

  const order = m => m.chapter * 1000 + Number(m.stage.split('-')[1] || 0)
  const sorted = [...monsters].sort((a, b) => order(a) - order(b) || a.id.localeCompare(b.id))

  // Keep exact historical chapter grouping so Sumeru (#sumeru-monsters) stays at 16 native monsters
  return sorted.map(m => {
    if (m.chapter === 5) return ftById.get(m.id)
    if (m.chapter === 6) return ntById.get(m.id)
    const e = rules.enemies[m.id]
    const meta = sd.MONSTER_META[m.id]
    if (!meta) throw new Error('summary-data.cjs 缺少怪物元数据：' + m.id)

    const paceBase = e.secondsPerCell
    const paceScale = e.pace && e.pace !== 1 ? e.pace : 1
    const paceStr = paceScale === 1
      ? formatPace(paceBase)
      : paceBase.map(v => +(v / paceScale).toFixed(2)).join('～').replace(/^(\d+(?:\.\d+)?)～\1$/, '$1')

    const wardStr = e.ward
      ? (sd.EL[e.ward.element] || rules.elements[e.ward.element]?.name || e.ward.element) + e.ward.amount
      : undefined
    const shotDmg = e.rifle ? e.rifle.damage : undefined

    let skill = e.skill
    let rule = e.description
    if (!skill) {
      const earlySkill = {
        scout: () => ['贴身攻击', `沿本路推进，接触角色后停步，每秒造成 ${e.dps} 点伤害。生命低于 ${e.critical} 时倒下。`],
        guard: () => ['棍棒护甲', `先扣除 ${e.armor} 点护甲，再扣生命。破甲后变为普通丘丘人，移速不变。生命低于 ${e.critical} 时倒下。`],
        rock: () => ['厚重岩盾', `岩盾提供 ${e.armor} 点实体护甲。护甲耗尽后恢复普通丘丘人形态，生命低于 ${e.critical} 时倒下。`],
        brute: () => ['破盾狂暴', `持盾时每格用时 ${paceStr} 秒。木盾破碎后进入狂暴，移速提高至 ${e.rage / paceScale} 倍（每格只需 ${paceBase.map(v => +(v / e.rage).toFixed(2)).join('～')} 秒）。`],
        musketeer: () => ['驻足射击', `每走一格向同路前方最近的角色开一枪（每枪 ${shotDmg} 点），走满 ${e.rifle.steps} 格或遭到拦截时停步，每 ${e.rifle.period} 秒开火。生命低于 ${e.critical} 时倒下。`],
        cicinMage: () => ['召唤雷莹', `每 ${e.summon.period} 秒在身后一格召唤 ${e.summon.count} 只雷莹。生命低于 ${e.critical} 时倒下，已召出的雷莹仍会继续进攻。`],
        cicin: () => ['成对突袭', `仅由愚人众雷莹召唤，每次两只。每格用时 ${paceStr} 秒，接触角色后停步攻击。`],
        hammer: () => ['雷元素盾', `主动走满一格后开启 ${e.ward.amount} 单位雷盾，每场只开一次。护盾存在时本体免伤，破盾当击不穿透。生命低于 ${e.critical} 时倒下。`],
        cryoGunner: () => ['冰元素盾', `主动走满一格后开启 ${e.ward.amount} 单位冰盾，每场只开一次。开盾时清除附着，破盾当击不穿透。`]
      }
      ;[skill, rule] = earlySkill[m.id] ? earlySkill[m.id]() : ['普通攻击', '']
    }

    const frames = meta.sheet === 'sumeruMobs' ? sumeruFrames[m.id] : meta.frames
    if (!frames) throw new Error('找不到怪物精灵裁切框：' + m.id)

    return {
      id: m.id,
      name: m.name,
      family: m.family,
      stage: m.stage,
      chapter: m.chapter,
      chapters: meta.chapters || [String(m.chapter)],
      mode: m.mode,
      summonedBy: m.summonedBy || null,
      hp: e.hp,
      armor: e.armor || 0,
      dps: e.dps || 0,
      pace: paceStr,
      ward: wardStr,
      shot: shotDmg,
      skill,
      rule,
      weak: meta.weak,
      detail: meta.detail,
      timing: meta.timing,
      interrupt: meta.interrupt,
      form: meta.form,
      art: meta.art,
      spawn: meta.spawn,
      sign: meta.sign || e.sign || '',
      role: meta.role || m.family,
      counters: meta.counters || {},
      color: meta.color,
      sheet: meta.sheet,
      frames,
      mask: meta.mask,
      air: !!e.air,
      draft: !!meta.draft
    }
  })
}

function previewRoster() {
  const { items, archived } = data.heroIndex()
  const byId = new Map(data.manifest.roster.map(r => [r.id, r]))
  return [...items, ...archived].map(h => {
    const r = byId.get(h.id)
    return {
      id: h.id,
      name: h.name,
      code: h.code,
      regionName: h.regionName,
      kind: h.kind,
      status: h.kind === '留档' ? 'archived' : 'current',
      order: h.order || null,
      weapon: r.weapon || h.weapon || null,
      frames: r.frames.map(f => ({ action: f.action, file: f.file }))
    }
  })
}

function summaryData() {
  const allHeroes = buildAllHeroes()
  const allMonsters = buildAllMonsters()
  const activeHeroes = allHeroes.filter(h => h.status === 'current')
  const archivedHeroes = allHeroes.filter(h => h.status === 'archived')
  const natlanHeroes = allHeroes.filter(h => h.region === 'natlan').map(buildHeroDetailLegacy)
  const otherHeroes = allHeroes.filter(h => h.region === 'other').map(buildHeroDetailLegacy)
  const airHeroes = activeHeroes.filter(h => h.antiAir).map(h => h.name)
  const guardNames = activeHeroes.filter(h => h.kind === '守护').map(h => h.name)
  const families = [...new Set(allMonsters.map(m => m.family))]

  const ftSorted = allMonsters.filter(m => m.chapter === 5)
  const ntSorted = allMonsters.filter(m => m.chapter === 6)
  return {
    stats: {
      current: activeHeroes.length,
      deploy: activeHeroes.filter(h => h.kind === '部署').length,
      guardians: guardNames.length,
      archived: archivedHeroes.length,
      ultimates: activeHeroes.filter(h => h.tags.includes('终结技')).length,
      monsters: allMonsters.length,
      families: families.length,
      frames: frameCount
    },
    portraitSheet: {
      src: '../../assets/runtime/units/portraits.webp',
      width: 3240,
      height: 2160
    },
    factions: sd.FACTIONS,
    scenes: sd.SCENES,
    monsterSheets: sd.MONSTER_SHEETS,
    sumeruFamilyNote: sd.SUMERU_FAMILY_NOTE,
    sharedKairagi: sd.SHARED_KAIRAGI,
    assistNotes: sd.ASSIST_NOTES,
    heroes: allHeroes,
    monsters: allMonsters,
    natlanHeroes,
    otherHeroes,
    fontaineMonsters: ftSorted,
    natlanMonsters: ntSorted,
    airHeroes,
    guardNames,
    nonAttackHeroes: sd.NON_ATTACK_HEROES
  }
}

function renderPortraitHtml(h, sheet) {
  if (h.portrait) {
    const [sx, sy, sw, sh] = h.portrait
    return `<svg aria-hidden="true" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="xMidYMin slice"><image href="${sheet.src}" width="${sheet.width}" height="${sheet.height}"/></svg>`
  }
  return `<img alt="" loading="lazy" src="${esc(h.portraitFallback)}">`
}

function renderBadges(h) {
  let out = ''
  if (h.tags.includes('终结技')) out += '<b class="tag-pill ult">终结技</b>'
  if (h.tags.includes('原石')) out += '<b class="tag-pill mint">原石</b>'
  if (h.status === 'archived') out += '<b class="tag-pill archived">留档</b>'
  return out
}

function renderHeroRow(h, sheet) {
  const sub = h.status === 'archived'
    ? `留档 · 原 ${h.origCode || '—'}`
    : `${h.code} · ${h.kind}`
  const cdSub = h.kind === '守护'
    ? (h.uses === null ? '<small>无限次</small>' : `<small>每路 ${h.uses} 次</small>`)
    : ''
  const elChip = h.elKey
    ? `<span class="el-chip" style="--el:${sd.EL_COLOR[h.elKey]}">${esc(h.el)}</span>`
    : '<span class="el-chip none">无</span>'
  const searchExtra = [
    h.id, h.name, h.regionName, h.code, h.kind, h.el, h.weapon, h.role,
    h.title, h.description, ...h.tags, h.antiAir ? '对空' : '', h.status === 'archived' ? '留档 停用' : ''
  ].join(' ')
  return `<tr id="hero-${h.id}" data-kind="${h.kind}" data-id="${h.id}" data-name="${esc(h.name)}" data-stage="${esc(h.code)}" data-region="${esc(h.regionName)}" data-el="${esc(h.elKey)}" data-tags="${esc(h.tags.join(','))}" data-air="${h.antiAir ? '1' : '0'}" data-status="${h.status}" data-search="${esc(searchExtra)}" style="--tone:${h.color}">`
    + `<th scope="row"><button type="button" class="identity" aria-label="查看${esc(h.name)}的动作帧与机制详情" aria-haspopup="dialog">`
    + `<span class="portrait">${renderPortraitHtml(h, sheet)}</span>`
    + `<span class="name">${esc(h.name)}${renderBadges(h)}<small>${esc(sub)}</small></span>`
    + `</button></th>`
    + `<td data-label="原石" class="num">${esc(h.cost)}</td>`
    + `<td data-label="冷却" class="num">${esc(h.cd)}${cdSub}</td>`
    + `<td data-label="生命" class="num">${esc(h.hp)}</td>`
    + `<td class="effect"><div class="effect-meta">${elChip}<span class="meta-pill">${esc(h.weapon)}</span>${h.antiAir ? '<span class="meta-pill air">可对空</span>' : ''}<span class="meta-pill subtle">${esc(h.limit)}</span></div><b>${esc(h.title)}</b>${esc(h.description)}</td>`
    + `</tr>`
}

function renderHeroCard(h, sheet) {
  const sub = h.status === 'archived' ? `留档 · 原 ${h.origCode || '—'}` : `${h.code} · ${h.kind}`
  const elChip = h.elKey
    ? `<span class="el-chip" style="--el:${sd.EL_COLOR[h.elKey]}">${esc(h.el)}</span>`
    : '<span class="el-chip none">无</span>'
  return `<article class="hero-card" data-id="${h.id}" data-kind="${h.kind}" data-el="${esc(h.elKey)}" data-tags="${esc(h.tags.join(','))}" data-air="${h.antiAir ? '1' : '0'}" data-status="${h.status}" style="--tone:${h.color}">`
    + `<button type="button" class="hero-card-btn" aria-haspopup="dialog" aria-label="查看${esc(h.name)}详情">`
    + `<div class="hc-top"><span class="hc-portrait">${renderPortraitHtml(h, sheet)}</span><div class="hc-head"><div class="hc-name">${esc(h.name)}${renderBadges(h)}</div><div class="hc-sub">${esc(h.regionName)} · ${esc(sub)}</div><div class="hc-chips">${elChip}<span class="meta-pill">${esc(h.weapon)}</span>${h.antiAir ? '<span class="meta-pill air">可对空</span>' : ''}</div></div></div>`
    + `<dl class="hc-stats"><div><dt>原石</dt><dd>${esc(h.cost)}</dd></div><div><dt>冷却</dt><dd>${esc(h.cd)}</dd></div><div><dt>生命</dt><dd>${esc(h.hp)}</dd></div><div><dt>上限</dt><dd>${esc(h.limit.replace('全场 ', '').replace('每路 ', '路'))}</dd></div></dl>`
    + `<p class="hc-desc"><b>${esc(h.title)}</b>${esc(h.description)}</p>`
    + `<div class="hc-foot"><span>${h.frames.length} 帧动作</span><span class="hc-more">查看详情 ↗</span></div>`
    + `</button></article>`
}

function renderSection(f, sectionHeroes, sheet, sceneMap) {
  const plates = (f.scenes || []).map(sid => {
    const sc = sceneMap.get(sid)
    const raw = sc.views[0].src
    return `<button type="button" class="plate" data-scene="${sc.id}" aria-haspopup="dialog" aria-label="预览${esc(sc.name)}战场${esc(sc.title)}" style="--shade:${sc.shade};--light:${sc.light}">`
      + `<img alt="" loading="lazy" src="${raw}">`
      + `<span class="plate-text"><span class="eyebrow">${esc(sc.place)}　/　${esc(sc.chapter)}</span><strong>${esc(sc.title)}</strong></span>`
      + `<span class="enlarge">预览战场 ↗</span></button>`
  }).join('')
  const platesWrap = plates
    ? (f.scenes.length > 1 ? `<div class="plate-grid">${plates}</div>` : plates)
    : ''
  const noteHtml = f.note
    ? `<div class="section-note"><p>${esc(f.note)}</p></div>`
    : ''
  const guides = (sd.SECTION_GUIDES[f.key] || []).map(g => {
    if (typeof g === 'string') return g.replaceAll('sm-guide', 'guide-fold')
    return `<p class="draft-foot">${g.html}</p>`
  })
  const topGuides = guides.filter(g => g.startsWith('<details')).join('')
  const footGuides = guides.filter(g => !g.startsWith('<details')).join('')

  return `<section id="${f.key}" data-region="${esc(f.name)}" style="--accent:${f.accent};--badge-bg:${f.badgeBg};--badge-line:${f.badgeLine};--head-bg:${f.headBg}">`
    + `<div class="section-head"><h2><span>${f.code}</span>${esc(f.name)}<em>${esc(f.subtitle)}</em></h2>`
    + `<span class="sec-count">${sectionHeroes.filter(h => h.status === 'current').length} 名现行${sectionHeroes.some(h => h.status === 'archived') ? ' · ' + sectionHeroes.filter(h => h.status === 'archived').length + ' 名留档' : ''}</span></div>`
    + platesWrap
    + noteHtml
    + topGuides
    + `<div class="table-wrap"><table aria-label="${esc(f.name)}角色"><colgroup><col class="hero"><col class="stat"><col class="stat"><col class="stat"><col></colgroup>`
    + `<thead><tr><th scope="col">角色</th><th scope="col">原石</th><th scope="col">冷却</th><th scope="col">生命</th><th scope="col">机制与标签</th></tr></thead>`
    + `<tbody>${sectionHeroes.map(h => renderHeroRow(h, sheet)).join('\n')}</tbody></table></div>`
    + `<div class="card-grid" aria-label="${esc(f.name)}角色卡片">${sectionHeroes.map(h => renderHeroCard(h, sheet)).join('\n')}</div>`
    + footGuides
    + `</section>`
}

function renderSummaryHtml(bundle) {
  const sceneMap = new Map(bundle.scenes.map(s => [s.id, s]))
  const sectionsHtml = bundle.factions.map(f => {
    const hs = bundle.heroes.filter(h => h.region === f.key)
    return renderSection(f, hs, bundle.portraitSheet, sceneMap)
  }).join('\n')

  const quickNav = bundle.factions.map(f => {
    const cnt = bundle.heroes.filter(h => h.region === f.key && h.status === 'current').length
    return `<button type="button" data-jump="${f.key}" style="--c:${f.accent}">${esc(f.name)}<small>${cnt}</small></button>`
  }).join('')

  const elButtons = [
    ['', '全部元素', '#52636a'],
    ...Object.entries(sd.EL).map(([k, v]) => [k, v, sd.EL_COLOR[k]])
  ].map(([k, label, col], i) => `<button type="button" data-el="${k}" aria-pressed="${i === 0}" style="--el:${col}">${k ? '<i class="el-dot"></i>' : ''}${label}</button>`).join('')

  const sumeruEnemyGuidesHtml = sd.SUMERU_ENEMY_GUIDES
    .map(g => g.replaceAll('sm-guide', 'guide-fold'))
    .join('')

  const sceneOptions = bundle.scenes
    .map(s => `<option value="${s.id}">${esc(s.name)} · ${esc(s.title)}</option>`)
    .join('')

  const safeJson = JSON.stringify(bundle)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')

  const st = bundle.stats
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>风起地 · 角色汇总</title>
<style>
*{box-sizing:border-box}
:root{
  --ink:#182e3d;--muted:#5a6b74;--line:#dbd6c7;--paper:#fffef9;--bg:#f3f0e7;
  --pine:#16645e;--gold:#9c7540;--serif:"Songti SC","Noto Serif CJK SC",SimSun,serif;
  --sans:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;
  --shadow:0 4px 18px rgba(34,36,26,.07),0 0 0 1px var(--line);
}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);font:15px/1.68 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
main,.head-inner{width:min(1240px,94%);margin:auto}
button,input,select{font:inherit;color:inherit}
button{background:none;border:0;cursor:pointer;padding:0}
a{color:var(--pine);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #4fb8a2;outline-offset:2px}
h1,h2,h3,p{margin:0}
[hidden]{display:none!important}

/* Header */
header{
  background:radial-gradient(ellipse at 92% 115%,#2b6862,transparent 56%),linear-gradient(125deg,#12293a,#1b3b4b);
  color:#fff6dc;border-bottom:3px solid #c3a46a;
}
body.bestiary header{
  background:radial-gradient(ellipse at 85% 120%,#7a4f72,transparent 58%),linear-gradient(125deg,#211b36,#2d2449);
}
.head-inner{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px 0 22px}
.brand{display:flex;align-items:center;gap:16px;min-width:0}
.brand svg{width:54px;height:54px;color:#f1d69b;flex:none}
h1{font:700 30px/1.3 var(--serif);letter-spacing:2.5px}
header p{color:#c9e1dd;margin-top:4px;font-size:14px;letter-spacing:.4px}
body.bestiary header p{color:#e6d8eb}
.head-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
#collection{display:flex;align-items:center;gap:4px;padding:4px;border:1px solid #efdba855;border-radius:8px 16px 8px 8px;background:#08152352}
#collection button{padding:7px 17px;border-radius:5px 12px 5px 5px;color:#eee2c8;font-weight:600;white-space:nowrap;transition:background .15s}
#collection button[aria-pressed=true]{background:#fff0cf;color:#273240}
#collection button:hover:not([aria-pressed=true]){background:#ffffff16}
#collection small{margin-left:6px;font-size:12px;opacity:.82}
#print{border:1px solid #dfc89aa8;color:#ffebb9;padding:7px 16px;border-radius:6px 12px;white-space:nowrap;font-weight:500}
#print:hover{background:#ffffff18}
#print:disabled{opacity:.45;cursor:not-allowed}

/* Overview ribbon */
.overview{
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin:20px 0 14px;padding:13px 18px;background:var(--paper);
  border-radius:8px 18px 8px 8px;box-shadow:var(--shadow);
}
.ov-stats{display:flex;align-items:center;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
.ov-stats b{font:700 18px/1 Georgia,serif;color:var(--pine);margin-right:3px}
.ov-links{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:13px}
.ov-links a{padding:4px 10px;border-radius:5px 10px;background:#ebf2ef;font-weight:600}
.ov-links a:hover{background:#dceae4;text-decoration:none}
.quick-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 16px}
.quick-nav button{
  padding:4px 12px;border-radius:999px;font-size:13px;font-weight:600;
  background:color-mix(in srgb,var(--c) 11%,white);color:var(--c);
  border:1px solid color-mix(in srgb,var(--c) 28%,transparent);
}
.quick-nav button:hover{background:color-mix(in srgb,var(--c) 19%,white)}
.quick-nav small{margin-left:5px;opacity:.75;font-size:11px}

/* Filters */
.tools{
  display:flex;flex-direction:column;gap:10px;margin:0 0 14px;padding:14px 16px;
  background:var(--paper);border-radius:8px 16px 8px 8px;box-shadow:var(--shadow);
}
.tools-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.filters,.el-filters,.view-switch{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.filters button{padding:5px 12px;border-radius:5px 10px;font-size:14px;font-weight:600;color:#3b4d57}
.filters button:hover{background:#ebe7dc}
.filters [aria-pressed=true],.filters [aria-pressed=true]:hover{background:var(--pine);color:#fff}
.el-filters button{
  display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;
  font-size:13px;font-weight:600;color:#4a5a63;background:#f2efe6;border:1px solid transparent;
}
.el-filters button:hover{background:#e7e2d5}
.el-filters button[aria-pressed=true]{
  background:color-mix(in srgb,var(--el) 16%,white);color:#1a2730;
  border-color:color-mix(in srgb,var(--el) 65%,transparent);
}
.el-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--el)}
.search-box{display:flex;align-items:center;gap:8px;flex:1;min-width:220px;max-width:340px;margin-left:auto}
.search-box input{
  width:100%;height:36px;padding:5px 12px;border:1px solid #cac4b4;border-radius:6px;
  background:#fffdf8;font-size:14px;
}
.view-switch{background:#ebe7dc;padding:3px;border-radius:6px 12px;gap:2px}
.view-switch button{padding:4px 12px;border-radius:4px 9px;font-size:13px;font-weight:600;color:#4e5c63}
.view-switch button[aria-pressed=true]{background:#fffef9;color:var(--pine);box-shadow:0 1px 4px rgba(0,0,0,.1)}
.result-bar{display:flex;align-items:center;gap:12px;font-size:13px;color:var(--muted);margin:0 0 18px;padding:0 2px}
#heroReset{color:var(--pine);font-weight:600;text-decoration:underline;text-underline-offset:3px}

/* Sections */
section{margin:24px 0 38px;--accent:var(--pine)}
.section-head{display:flex;align-items:center;gap:12px;margin-bottom:13px}
h2{display:flex;align-items:center;gap:11px;font:700 25px/1.3 var(--serif);letter-spacing:2px;color:var(--accent);flex:1;min-width:0}
h2 span{font:italic 21px Georgia,serif;letter-spacing:0;color:var(--gold)}
h2 em{font:600 12px/1.4 var(--sans);font-style:normal;letter-spacing:.6px;color:var(--accent);background:var(--badge-bg);border:1px solid var(--badge-line);border-radius:4px 10px;padding:3px 9px;white-space:nowrap}
h2:after{content:"";height:1px;background:linear-gradient(90deg,var(--gold),transparent);flex:1;opacity:.65}
.sec-count{font-size:13px;color:var(--muted);white-space:nowrap}
.section-note{margin:12px 0;padding:10px 14px;border-left:3px solid var(--accent);background:color-mix(in srgb,var(--accent) 5%,white);border-radius:0 8px 8px 0;font-size:14px;color:#414d57}

/* Scene plates */
.plate-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.plate{
  position:relative;display:flex;align-items:center;justify-content:space-between;
  width:100%;height:clamp(124px,12.5vw,156px);margin-bottom:12px;padding:0 26px;
  border-radius:8px 20px 8px 8px;overflow:hidden;text-align:left;color:#fff;
  background:var(--shade,#1c2a3a);isolation:isolate;box-shadow:var(--shadow);
}
.plate img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;z-index:-2;transition:transform .3s ease}
.plate:hover img{transform:scale(1.03)}
.plate:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(94deg,var(--shade,#1c2a3a) 0%,color-mix(in srgb,var(--shade,#1c2a3a) 72%,transparent) 32%,transparent 72%),linear-gradient(0deg,rgba(12,12,24,.45),transparent 42%)}
.plate strong{display:block;font:700 28px/1.35 var(--serif);letter-spacing:.16em;text-shadow:0 2px 8px rgba(0,0,0,.45)}
.plate .eyebrow{font:600 12px/1.5 var(--sans);color:#ffe4af;letter-spacing:.18em}
.plate .enlarge{padding:6px 13px;border-radius:5px 12px;background:rgba(16,18,28,.72);border:1px solid #f6ddaf99;font-size:13px;color:#ffebc4;align-self:flex-end;margin-bottom:16px;white-space:nowrap}
.plate:hover .enlarge{background:var(--light,#356f61)}

/* Guides */
.guide-fold{margin:8px 0 12px;font-size:14px;background:var(--paper);border:1px solid var(--line);border-radius:6px 14px 6px 6px;padding:8px 14px}
.guide-fold>summary{cursor:pointer;font-weight:600;color:var(--accent);width:fit-content}
.guide-fold p{margin-top:8px;padding:7px 12px;background:#faf8f1;border-left:2px solid color-mix(in srgb,var(--accent) 45%,transparent);border-radius:0 6px 6px 0;line-height:1.68}
.draft-foot{font-size:13px;margin:10px 0 0;color:var(--muted)}
.draft-foot b{color:var(--accent)}

/* Hero table */
.table-wrap{overflow:hidden;border-radius:8px 18px 8px 8px;background:var(--paper);box-shadow:var(--shadow)}
table{table-layout:fixed;width:100%;border-collapse:collapse}
.hero{width:21%}.stat{width:8.5%}
thead th{background:var(--head-bg,#203d4b);color:#ffefc9;letter-spacing:1.4px;font-size:14px;padding:10px 12px;text-align:left}
thead th:first-child{padding-left:18px}
th:not(:first-child):not(:last-child),td.num{text-align:center}
tbody td,tbody th{padding:13px 10px;vertical-align:middle}
tbody th{padding-left:18px;text-align:left}
tbody tr+tr>*{border-top:1px solid #e7e2d5}
tbody tr:nth-child(even):not([data-kind=守护]):not([data-status=archived]){background:#faf9f3}
tbody tr[data-kind=守护]{background:#fbf4e3}
tbody tr[data-status=archived]{background:#f1ede5;opacity:.88}
tbody tr:hover{background:#eaf3ee}
.identity{display:flex;align-items:center;gap:12px;width:100%;text-align:left}
.identity:hover .name{text-decoration:underline;text-underline-offset:3px}
.portrait{
  display:block;flex:none;width:62px;height:66px;overflow:hidden;
  border-radius:6px 14px 6px 6px;border:1px solid rgba(25,35,50,.18);
  background:radial-gradient(ellipse at 50% 100%,color-mix(in srgb,var(--tone) 75%,white),#2a3140);
  position:relative;
}
.portrait svg,.portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top}
.portrait:after{content:"";position:absolute;right:4px;bottom:4px;width:6px;height:6px;border-right:2px solid #fff;border-bottom:2px solid #fff;filter:drop-shadow(0 0 2px #0009)}
.name{font:700 16px/1.35 var(--sans);min-width:0}
.name small{display:block;font:500 12px/1.4 var(--sans);color:var(--muted);margin-top:2px;white-space:nowrap}
[data-kind=守护] .name small{color:#8a5620}
td.num{font-size:15px;font-weight:650;white-space:nowrap}
td.num:nth-child(2){color:#895f24}
td.num small{display:block;font-size:11px;font-weight:500;color:#8a5620}
.effect{padding-right:20px;font-size:14px;line-height:1.66}
.effect b{color:var(--accent);margin-right:8px}
.effect-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:4px}

/* Badges & chips */
.tag-pill{display:inline-block;margin-left:5px;padding:1px 6px;border-radius:999px;font:700 10.5px/1.35 var(--sans);vertical-align:middle;white-space:nowrap}
.tag-pill.ult{color:#ffe6e8;background:linear-gradient(120deg,#9b1830,#5d1331);border:1px solid #f0959f}
.tag-pill.mint{color:#6f4a07;background:#fae9be;border:1px solid #dfbb69}
.tag-pill.archived{color:#4f4940;background:#dfd9cd;border:1px solid #bdb5a6}
.el-chip{display:inline-block;padding:1px 7px;border-radius:4px 8px;font:700 11px/1.4 var(--sans);color:#fff;background:var(--el)}
.el-chip.none{color:#5e6770;background:#e4e2db}
.meta-pill{display:inline-block;padding:1px 7px;border-radius:4px;font:600 11px/1.4 var(--sans);color:#42525b;background:#ece9df}
.meta-pill.air{color:#12596b;background:#d8eef4}
.meta-pill.subtle{color:#637078;background:#f4f2eb}

/* Card grid mode */
.card-grid{display:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
#heroPage.cards .table-wrap{display:none}
#heroPage.cards .card-grid{display:grid}
.hero-card{border-radius:8px 18px 8px 8px;background:var(--paper);box-shadow:var(--shadow);overflow:hidden;transition:transform .15s,box-shadow .15s}
.hero-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(25,35,30,.12),0 0 0 1px color-mix(in srgb,var(--accent) 40%,var(--line))}
.hero-card[data-kind=守护]{background:#fcf6e7}
.hero-card[data-status=archived]{background:#f1ede5;opacity:.88}
.hero-card-btn{display:flex;flex-direction:column;width:100%;height:100%;padding:14px;text-align:left;gap:10px}
.hc-top{display:flex;gap:12px;align-items:center}
.hc-portrait{flex:none;width:68px;height:72px;border-radius:7px 14px 7px 7px;overflow:hidden;border:1px solid rgba(25,35,50,.18);background:radial-gradient(ellipse at 50% 100%,color-mix(in srgb,var(--tone) 75%,white),#262c3b)}
.hc-portrait svg,.hc-portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top}
.hc-head{min-width:0}
.hc-name{font:700 17px/1.3 var(--sans)}
.hc-sub{font-size:12px;color:var(--muted);margin:2px 0 5px}
.hc-chips{display:flex;gap:4px;flex-wrap:wrap}
.hc-stats{display:grid;grid-template-columns:repeat(4,1fr);margin:0;padding:8px 4px;background:#f7f4ec;border-radius:6px;text-align:center}
.hc-stats div+div{border-left:1px solid #e4decb}
.hc-stats dt{font-size:11px;color:var(--muted)}
.hc-stats dd{margin:1px 0 0;font:700 13px/1.3 var(--sans);color:var(--ink)}
.hc-desc{font-size:13px;line-height:1.58;color:#31414d;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;flex:1}
.hc-desc b{color:var(--accent);margin-right:6px}
.hc-foot{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);border-top:1px solid #eae4d6;padding-top:8px}
.hc-more{color:var(--accent);font-weight:600}

#empty,#noBeast{margin:48px auto;text-align:center;color:var(--muted)}
footer{font-size:13px;color:var(--muted);border-top:1px solid #cbc1af;padding:18px 0 34px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}

/* Dialogs */
.design-dialog{color:#232838;background:#fdfbf4;border:1px solid #d4c19c;border-radius:10px 24px 10px 10px;padding:0;width:min(820px,94vw);max-height:92dvh;overscroll-behavior:contain;box-shadow:0 26px 86px rgba(10,12,26,.42)}
.design-dialog::backdrop{background:rgba(16,18,32,.7);backdrop-filter:blur(5px)}
body:has(dialog[open]){overflow:hidden}
.design-dialog .topline,.design-dialog .toolbar,.view-buttons{display:flex;align-items:center;justify-content:space-between;gap:12px}
.design-dialog .topline{position:sticky;top:0;z-index:2;border-bottom:1px solid #d3c39e;padding:15px 22px;background:linear-gradient(120deg,var(--shade,#1c2a3a),var(--light,#3b5b6b));color:#fff3d2}
.design-dialog h3{font:700 22px/1.35 var(--serif);letter-spacing:1.5px;margin:0}
.design-dialog .tagline{color:#e6eef0;font-size:13px;margin-top:2px}
.design-dialog .close{font:24px/1 system-ui;border-radius:50%;border:1px solid #f2dca780;color:#fff1c5;width:34px;height:34px;flex:none;display:grid;place-items:center;padding:0 0 3px}
.design-dialog .close:hover{background:#ffffff24}
.design-dialog .toolbar{position:sticky;bottom:0;z-index:2;background:#fdfbf4;padding:11px 20px;border-top:1px solid #ded6c9;flex-wrap:wrap}
.design-dialog .toolbar button,.design-dialog .toolbar a{border-radius:5px 10px;font-size:14px;color:var(--pine);font-weight:600;padding:5px 12px;white-space:nowrap}
.design-dialog .toolbar button:hover,.design-dialog .toolbar a:hover{background:#e7f0ed;text-decoration:none}
.design-dialog .toolbar button[aria-pressed=true]{background:var(--pine);color:#fff}
.design-dialog .toolbar span{font:italic 14px Georgia,serif;color:var(--gold)}

#sheetBody{padding:18px 22px}
.frames{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:14px;background:radial-gradient(ellipse at 50% 110%,#3d5561,#1a2633);border-radius:8px 16px 8px 8px}
.frames figure{margin:0;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 6px 8px;border-radius:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,235,190,.12)}
.frames img{display:block;width:100%;height:clamp(100px,18vh,165px);object-fit:contain;filter:drop-shadow(0 5px 5px rgba(0,0,0,.35))}
.frames figcaption{margin-top:6px;font-size:12px;color:#fae4b8;letter-spacing:.6px}
.frames figcaption i{font:italic 11px Georgia,serif;opacity:.75;margin-right:5px}
.chip-grid{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}
.chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:6px;background:#f3efe4;border:1px solid #e2dccb;font-size:12px}
.chip b{color:var(--muted);font-weight:500}
.sheetInfo{font-size:14px;line-height:1.7}
.sheetInfo p{margin-top:9px}
.sheetInfo p b{color:var(--pine);margin-right:8px}
.dlg-action-link{border:1px solid #b8d1ca!important;background:#eef6f3}

/* Scene dialog */
#sceneDlg{width:min(96vw,1460px,calc((100dvh - 145px)*1.7778))}
#sceneChapter{margin-left:auto;cursor:pointer;border:1px solid #fff1ca88;border-radius:5px 10px;padding:5px 10px;color:#fff3ce;background:#18172c66;font-size:13px}
#sceneChapter option{color:var(--ink);background:var(--paper)}
.scenePanel{position:relative;background:#1c2430}
.scenePanel img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
.scenePanel.grid:after{
  content:"";position:absolute;left:12.5%;top:25.23148%;width:75%;height:53.7037%;
  outline:2px solid #ffefbf;
  background:repeating-linear-gradient(90deg,#fffbebc0 0 1px,transparent 1px 11.111111%),repeating-linear-gradient(0deg,#fffbebc0 0 1px,transparent 1px 20%),rgba(30,36,64,.25);
  pointer-events:none;
}
.view-buttons{gap:4px;flex-wrap:wrap}

/* Monster page */
#monsterPage{--violet:#60417b}
.beast-tools{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:20px 0 12px;padding:13px 16px;background:var(--paper);border-radius:8px 16px 8px 8px;box-shadow:var(--shadow)}
#chapters,#families,#beastViews,.beast-query,.beast-caption,.responses{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#chapters button{padding:5px 14px;border-radius:5px 10px;font-weight:600;font-size:14px}
#chapters button:hover{box-shadow:inset 0 0 0 1px #69458580}
#chapters button[aria-pressed=true]{background:var(--violet);color:#fff}
#families{order:3;flex-basis:100%;border-top:1px solid #e3ddd0;padding-top:10px}
#families button{padding:3px 11px;border-radius:5px 9px;font-size:13px;font-weight:600;color:#4a4558}
#families button:hover{background:#ebe5f2}
#families button[aria-pressed=true]{background:#e3d9ee;color:#523270}
.beast-query{gap:8px;margin-left:auto}
.beast-query input,.beast-query select{height:36px;background:#fffdf8;border:1px solid #cac4b4;border-radius:6px;padding:4px 10px;font-size:14px}
.beast-query select{width:170px}
.beast-query input{width:220px}
.guide-notes>summary{cursor:pointer;font-weight:600;color:#5b4275;font-size:14px;width:fit-content}
.tactics{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:8px;padding:16px 20px;background:var(--paper);border-radius:8px 16px 8px 8px;box-shadow:var(--shadow)}
.note-block{font-size:14px;line-height:1.68;color:#4d4e5e}
.note-block+div{border-left:1px solid #e5ddc9;padding-left:22px}
.note-block strong{color:#48345f;font:700 16px/1.6 var(--serif)}
.note-block summary{cursor:pointer;color:var(--violet);font-weight:600;font-size:13px;margin-top:4px}
.beast-caption{justify-content:space-between;margin:18px 0 12px;gap:10px}
.beast-caption h2{margin:0;font-size:23px;color:#44325a;flex:none}
.beast-caption h2:after{display:none}
#beastCount{color:#836132;font-size:14px;font-weight:600}
#resetBeasts{color:#674384;font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
#previewField{color:#694982;font-size:13px;font-weight:600;border:1px solid #c9b6cc;padding:4px 12px;border-radius:5px 10px;margin-left:auto}
#previewField:hover{background:#eadfec}
#beastViews{background:#e7e1d9;border-radius:6px 12px;padding:3px;gap:2px}
#beastViews button{font-size:13px;font-weight:600;padding:4px 12px;border-radius:4px 9px}
#beastViews button[aria-pressed=true]{background:var(--violet);color:#fff}
#beastTip{font-size:13px;color:#564368;margin:0 0 14px}

#bestiarum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:28px}
.enemy-card{border-radius:8px 18px 8px 8px;overflow:hidden;background:var(--paper);box-shadow:var(--shadow);display:flex;flex-direction:column}
.enemy-title{position:relative;isolation:isolate;display:flex;align-items:flex-start;flex-direction:column;justify-content:center;width:100%;height:148px;padding:16px;color:#fff;text-align:left;overflow:hidden;background:radial-gradient(ellipse at 80% 90%,var(--tone),transparent 76%),#26243c}
.enemy-title::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#17162fbd,transparent 80%),linear-gradient(0deg,#1e173a66,transparent 55%);z-index:-2}
.enemy-title::after{content:"";position:absolute;right:5%;top:11%;height:78%;aspect-ratio:1;border:1px solid #fff2d040;transform:rotate(45deg);border-radius:20px;z-index:-1}
.enemy-title:hover{filter:brightness(1.08)}
.enemy-title svg,.enemy-title img{position:absolute;right:2%;width:45%;height:86%;top:7%;z-index:0;object-fit:contain;filter:drop-shadow(0 5px 4px #10082152)}
.enemy-title span,.enemy-title b{position:relative;z-index:1;text-shadow:0 1px 4px #1f122f66}
.enemy-title b{font:700 21px/1.4 var(--serif);margin:4px 0 2px}
.enemy-title .beast-meta{font-size:12px;color:#ffe0a7;font-weight:600}
.enemy-title .beast-open{color:#f4e9fa;font-size:12px}
.enemy-stats{display:grid;grid-template-columns:repeat(4,1fr);padding:11px 6px;margin:0;background:#faf7f0;border-bottom:1px solid #ebe5da}
.enemy-stats div{text-align:center;line-height:1.3}
.enemy-stats div+div{border-left:1px solid #e4ddcb}
.enemy-stats dt{font-size:11px;color:#6b646d}
.enemy-stats dd{margin:2px 0 0;color:#443355;font:650 15px/1.3 var(--sans)}
.enemy-copy{padding:13px 15px 10px;font-size:13.5px;line-height:1.64;flex:1}
.enemy-copy b,.beast-text b{font-weight:650;color:#694483;margin-right:7px}
.enemy-copy p+p{margin-top:6px}
.enemy-copy p+p b,.beast-text .counter-head{color:#176759}
.responses{padding:9px 0 12px;margin:0 14px;border-top:1px solid #e2dece;gap:5px}
.responses button{font-size:12px;padding:2px 8px;font-weight:600;color:#136353;background:#e8f3ee;border-radius:4px 8px}
.responses button:hover,.responses button[aria-pressed=true]{background:#1d685e;color:#fff}
.responses .later{color:#7d541c;background:#f8ecd6}

#bestiarum.atlas{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
.atlas .enemy-title{height:auto;aspect-ratio:1/1.08;justify-content:flex-end;padding:0 0 10px;align-items:center}
.atlas .enemy-title svg,.atlas .enemy-title img{width:88%;right:6%;height:70%;top:5%}
.atlas .enemy-title b{font-size:16px;margin:0}
.atlas .beast-meta,.atlas .enemy-stats,.atlas .enemy-copy,.atlas .responses,.atlas .beast-open{display:none}

#beastBody{padding:18px 22px}
.beast-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:radial-gradient(ellipse at 50% 120%,var(--tone),transparent 90%),#252540;border-radius:8px 16px 8px 8px;color:#f8e0b4;overflow:hidden}
.monster-pose{padding:14px 10px 9px;text-align:center;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.monster-pose+figure{border-left:1px solid #ffe9c430}
.monster-pose svg,.monster-pose img{width:100%;height:clamp(140px,22vh,220px);object-fit:contain;filter:drop-shadow(0 5px 4px #10082152)}
.monster-pose figcaption{letter-spacing:2px;font-size:12px;margin-top:6px}
.beast-text{margin:12px 0 0;font-size:14px;line-height:1.68}
.beast-text p+p{margin-top:6px}
.beast-text .specific{padding:8px 12px;margin:10px 0;border-radius:6px 12px;background:#edf4ec}
.beast-text .specific p+p{margin-top:3px}
.beast-text .specific b{color:#166258}
.relation{background:#eee6f4;border-left:3px solid #674787;padding:9px 12px;margin-bottom:10px;border-radius:0 8px 8px 0}

/* Relation matrix */
#typeGrid{margin:0 0 24px}
.scroll-grid{max-height:72vh;overflow:auto;overscroll-behavior:contain;border-radius:8px 16px 8px 8px;box-shadow:0 0 0 1px #d9d1c3;scrollbar-color:#a99bb6 #e4dfd4;background:var(--paper)}
#typeGrid table{table-layout:auto;width:100%}
#typeGrid th,#typeGrid td{text-align:center;font:600 13px/1.25 var(--sans);padding:0;white-space:nowrap}
#typeGrid th{position:sticky;left:0;background:#f4eee4;z-index:2;padding:0 8px;border-top:1px solid #e6e0d4}
#typeGrid thead th{top:0;left:auto;z-index:3;background:#3b3255;color:#fff3d2;padding:0;border:0}
#typeGrid thead th:first-child{left:0;z-index:4;padding:0 8px}
#typeGrid thead button{font-size:12px;height:82px;padding:5px 4px;width:100%;display:block;color:#fff3d2}
#typeGrid thead button:hover{background:#624887}
#typeGrid svg,#typeGrid thead img{width:46px;height:46px;margin:0 auto 4px;display:block;object-fit:contain}
#typeGrid td button{display:block;width:100%;font-size:14px;height:32px;line-height:32px}
#typeGrid td button:hover,#typeGrid td button:focus-visible{box-shadow:inset 0 0 0 2px #8361a8}
#typeGrid .chosen th,#typeGrid .chosen td{background:#f5e7bb}
#typeGrid .key{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px;font-size:13px;margin:6px 0 10px}
#typeGrid .key b{display:inline-block;width:24px;border-radius:4px;text-align:center}
#typeGrid .good{color:#0d624e;background:#d1ede3}
#typeGrid .late{color:#8a490d;background:#f8e5c6}
#typeGrid .can{color:#677e9d;font-size:11px}
#typeGrid .assist{color:#936d43;font-size:12px}
#typeGrid .miss{color:#888394;background:#e7e3ed75}

@media screen and (max-width:1060px){
  .card-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  #bestiarum{grid-template-columns:repeat(2,minmax(0,1fr))}
  #bestiarum.atlas{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media screen and (max-width:880px){
  .head-inner{flex-wrap:wrap;padding:16px 0}
  h1{font-size:23px;letter-spacing:1px}
  .brand svg{width:40px;height:40px}
  .head-actions{width:100%;justify-content:space-between}
  #collection{flex:1}
  #collection button{flex:1;padding:6px 10px;font-size:14px}
  .overview{padding:11px 13px}
  .search-box{max-width:none;min-width:100%;margin-left:0}
  .plate-grid{grid-template-columns:1fr}
  .tactics{grid-template-columns:1fr;gap:12px}
  .note-block+div{border-left:0;border-top:1px solid #e5ddc9;padding-left:0;padding-top:12px}
  .table-wrap table,.table-wrap tbody{display:block}
  .table-wrap thead,.table-wrap colgroup{display:none}
  .table-wrap tbody tr{display:grid;grid-template-columns:repeat(3,1fr);padding:13px 14px;gap:10px 0}
  .table-wrap tbody tr+tr>*{border:0}
  .table-wrap tbody tr+tr{border-top:1px solid #e5dfd1}
  .table-wrap tbody th,.table-wrap .effect{grid-column:1/-1;padding:0}
  .table-wrap td.num{padding:0;text-align:left}
  .table-wrap td[data-label]:before{content:attr(data-label);display:block;font-size:11px;font-weight:500;color:var(--muted)}
  .table-wrap .effect{border-top:1px solid #ece6d8;padding-top:8px}
  .beast-query{width:100%;margin-left:0}
  .beast-query input,.beast-query select{flex:1;width:0;min-width:0}
  #bestiarum.atlas{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media screen and (max-width:620px){
  .card-grid,#bestiarum{grid-template-columns:1fr}
  #bestiarum.atlas{grid-template-columns:repeat(2,minmax(0,1fr))}
  .frames{grid-template-columns:repeat(2,minmax(0,1fr))}
  .plate{height:112px;padding:0 16px}
  .plate strong{font-size:22px}
  h2{font-size:21px}
}
@media screen and (max-height:460px) and (orientation:landscape){
  .head-inner{padding:10px 0}
  .brand svg{width:34px;height:34px}
  h1{font-size:20px}
  #sceneDlg{width:min(95vw,calc((100dvh - 104px)*1.7778));max-height:96dvh}
  #sceneDlg .topline,#sceneDlg .toolbar{padding:6px 12px}
}
@page{size:A4 portrait;margin:12mm}
@media print{
  body{font-size:9.5pt;background:#fff;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  header{background:#fff!important;color:var(--ink);border-width:1pt}
  header p{color:#355056!important}
  .overview,.quick-nav,.tools,.result-bar,.plate,.plate-grid,.guide-fold,.view-switch,#collection,#print,.beast-tools,#beastViews,#resetBeasts,#previewField,.design-dialog,.brand svg{display:none!important}
  main,.head-inner{width:100%}
  .head-inner{padding:0 0 8pt}
  #heroPage .table-wrap{display:block!important;box-shadow:none;border:1px solid #d4cebf}
  #heroPage .card-grid{display:none!important}
  section{margin:10pt 0;break-inside:auto}
  section+section{break-before:page}
  tr,.enemy-card{break-inside:avoid}
  .portrait{width:32pt;height:34pt}
  #bestiarum,#bestiarum.atlas{grid-template-columns:repeat(3,1fr);gap:8pt}
  .enemy-title{height:68pt}
  .scroll-grid{max-height:none;overflow:visible}
}
</style>
<header>
  <div class="head-inner">
    <div class="brand">
      <svg aria-hidden="true" viewBox="0 0 100 100"><g stroke="currentColor" fill="none" stroke-width="1.5"><circle cx="50" cy="50" r="35"/><path d="M22 22 50 35 78 22 65 50 78 78 50 65 22 78 35 50Z"/></g><path fill="currentColor" d="M50 1 60 40 99 50 60 60 50 99 40 60 1 50 40 40Z"/><path fill="#194651" d="M50 23 58 42 73 50 58 58 50 77 42 58 27 50 42 42Z"/><path fill="#9ae6cf" d="M50 33 55 45 66 50 55 55 50 67 45 55 34 50 45 45Z"/></svg>
      <div>
        <h1>风起地 · 角色汇总</h1>
        <p>六章可用 ${st.current} 名　·　${st.deploy} 名部署角色与 ${st.guardians} 名守护　·　另有 ${st.archived} 名留档</p>
      </div>
    </div>
    <div class="head-actions">
      <div id="collection" role="group" aria-label="选择图鉴">
        <button type="button" id="heroesTab" aria-pressed="true">角色汇总<small>${st.current}</small></button>
        <button type="button" id="monstersTab" aria-pressed="false">怪物汇总<small>${st.monsters}</small></button>
      </div>
      <button type="button" id="print">打印表格</button>
    </div>
  </div>
</header>
<main>
  <a id="heroes"></a>
  <div id="heroPage">
    <div class="overview">
      <div class="ov-stats">
        <span><b>${st.current}</b>现行角色</span>
        <span><b>${st.deploy}</b>部署</span>
        <span><b>${st.guardians}</b>守护</span>
        <span><b>${st.ultimates}</b>终结技</span>
        <span><b>${st.archived}</b>留档</span>
        <span><b>${st.frames}</b>动作帧</span>
        <span><b>${st.monsters}</b>怪物</span>
      </div>
      <div class="ov-links">
        <a href="角色动作预览.html">动作预览 ↗</a>
        <a href="../README.md">资源总目录 ↗</a>
        <a href="../../index.html">打开游戏 ↗</a>
      </div>
    </div>
    <nav class="quick-nav" aria-label="阵营快速跳转">${quickNav}</nav>
    <div class="tools">
      <div class="tools-row">
        <div class="filters" role="group" aria-label="筛选角色">
          <button type="button" data-filter="全部" aria-pressed="true">全部</button>
          <button type="button" data-filter="蒙德" aria-pressed="false">蒙德</button>
          <button type="button" data-filter="璃月" aria-pressed="false">璃月</button>
          <button type="button" id="pick-iz" data-filter="稻妻" aria-pressed="false">稻妻</button>
          <button type="button" id="pick-sm" data-filter="须弥" aria-pressed="false">须弥</button>
          <button type="button" id="pick-ft" data-filter="枫丹" aria-pressed="false">枫丹</button>
          <button type="button" id="pick-nt" data-filter="纳塔" aria-pressed="false">纳塔</button>
          <button type="button" id="pick-other" data-filter="其他" aria-pressed="false">其他</button>
          <button type="button" data-filter="部署" aria-pressed="false">部署</button>
          <button type="button" data-filter="守护" aria-pressed="false">守护</button>
          <button type="button" data-filter="终结技" aria-pressed="false">终结技</button>
          <button type="button" data-filter="原石" aria-pressed="false">原石</button>
          <button type="button" data-filter="对空" aria-pressed="false">对空</button>
          <button type="button" data-filter="留档" aria-pressed="false">留档</button>
        </div>
        <div class="search-box">
          <input id="heroSearch" type="search" aria-label="搜索角色、ID、关卡或机制" placeholder="搜索角色、ID、关卡、武器或机制">
        </div>
      </div>
      <div class="tools-row">
        <div class="el-filters" role="group" aria-label="筛选元素">${elButtons}</div>
        <div class="view-switch" role="group" aria-label="展示方式">
          <button type="button" data-hview="table" aria-pressed="true">表格总览</button>
          <button type="button" data-hview="cards" aria-pressed="false">卡片图鉴</button>
        </div>
      </div>
    </div>
    <div class="result-bar">
      <span id="heroCount" role="status">显示 ${st.current + st.archived} 名（含留档 ${st.archived} 名）</span>
      <button type="button" id="heroReset" hidden>清空筛选</button>
      <span>数据来源：<code>rules.js</code> · <code>assets/角色动作清单.json</code> · <code>poseatlas.js</code></span>
    </div>
    ${sectionsHtml}
    <p id="empty" hidden>没有匹配的角色，请更换筛选条件或关键词。</p>
    <footer>
      <span>六章七阵营　·　现行 ${st.current} 名（${st.deploy} 部署 + ${st.guardians} 守护）　·　留档 ${st.archived} 名　·　点击任意角色查看全部动作帧与判定详情</span>
      <span><a href="角色动作预览.html">动作预览</a> · <a href="../README.md">资源总目录</a></span>
    </footer>
  </div>

  <div id="monsterPage" hidden>
    <div class="beast-tools">
      <div id="chapters" role="group" aria-label="按出场章节筛选">
        <button type="button" data-chapter="" aria-pressed="true">全部章节</button>
        <button type="button" data-chapter="1" aria-pressed="false">蒙德</button>
        <button type="button" data-chapter="2" aria-pressed="false">璃月</button>
        <button type="button" data-chapter="3" aria-pressed="false">稻妻</button>
        <button type="button" data-chapter="4" aria-pressed="false">须弥</button>
        <button type="button" data-chapter="5" aria-pressed="false">枫丹</button>
        <button type="button" data-chapter="6" aria-pressed="false">纳塔</button>
      </div>
      <div class="beast-query">
        <select id="specialist" aria-label="按反制角色筛选"><option value="">全部对策角色</option></select>
        <input id="monsterSearch" type="search" aria-label="搜索怪物、关卡或机制" placeholder="搜索怪物、技能或反制">
      </div>
      <div id="families" role="group" aria-label="按类别筛选"></div>
    </div>
    <details class="guide-notes">
      <summary>先看起手，再选反制角色（时间、护甲与关卡约定）</summary>
      <div class="tactics">
        <div class="note-block">
          <strong>章节特点</strong>
          <p>蒙德先削实体护甲，璃月用对应元素削盾，稻妻留意怪物蓄力，须弥看准破甲露核时机，枫丹关注蓄力打断与水免疫，纳塔留意深渊护盾（纳塔角色每击削 3 点，其他角色每击削 1 点）。</p>
        </div>
        <div class="note-block">
          <strong>时间与判定约定</strong>
          <p>按实际出场章节筛选，重复登场的怪物只计一次。怪物中心进入最右格后开始计时，秒／格代表主动走完一格所需时间。冻结、石化暂停蓄力和行动，定身只限制移动。</p>
        </div>
      </div>
    </details>
    <div id="smGuide" hidden>${sumeruEnemyGuidesHtml}</div>
    <div class="beast-caption">
      <h2 id="beastHeading">全部怪物</h2>
      <span id="beastCount" role="status"></span>
      <button type="button" id="resetBeasts" hidden>清空筛选</button>
      <button type="button" id="previewField" aria-haspopup="dialog">战场预览 ↗</button>
      <div id="beastViews" role="group" aria-label="展示方式">
        <button type="button" data-mode="info" aria-pressed="true">机制</button>
        <button type="button" data-mode="links" aria-pressed="false">克制表</button>
        <button type="button" data-mode="move" aria-pressed="false">行进</button>
        <button type="button" data-mode="strike" aria-pressed="false">出招</button>
      </div>
    </div>
    <p id="beastTip" hidden></p>
    <div id="typeGrid" hidden></div>
    <div id="bestiarum"></div>
    <p id="noBeast" hidden>没有匹配的怪物，请更换关键词或清空筛选。</p>
    <footer>
      <span>六章怪物　·　${st.families} 类 ${st.monsters} 种　·　点击怪物查看双帧、反制条件和判定示例</span>
      <span><a href="#heroes">返回角色汇总</a></span>
    </footer>
  </div>
</main>

<dialog id="sheetDlg" class="design-dialog" aria-labelledby="sheetTitle">
  <div class="topline"><div><h3 id="sheetTitle"></h3><div id="sheetSub" class="tagline"></div></div><button type="button" class="close" aria-label="关闭角色详情">×</button></div>
  <div id="sheetBody"></div>
  <div class="toolbar">
    <button type="button" class="step" id="prev">← 上一名</button>
    <span id="sheetIndex"></span>
    <a id="sheetPreviewLink" class="dlg-action-link" href="角色动作预览.html">动作预览 ↗</a>
    <button type="button" class="step" id="next">下一名 →</button>
  </div>
</dialog>

<dialog id="sceneDlg" class="design-dialog" aria-labelledby="sceneTitle">
  <div class="topline">
    <div><h3 id="sceneTitle"></h3><div class="tagline"></div></div>
    <select id="sceneChapter" aria-label="切换战场">${sceneOptions}</select>
    <button type="button" class="close" aria-label="关闭战场预览">×</button>
  </div>
  <div class="scenePanel"><img id="sceneImg" alt=""></div>
  <div class="toolbar">
    <div class="view-buttons" role="group" aria-label="选择场景视图"></div>
    <a id="get-scene" download>保存原画</a>
  </div>
</dialog>

<dialog id="beastDlg" class="design-dialog" aria-labelledby="beastTitle">
  <div class="topline"><div><h3 id="beastTitle"></h3><div class="tagline" id="beastSub"></div></div><button type="button" class="close" aria-label="关闭怪物详情">×</button></div>
  <div id="beastBody"></div>
  <div class="toolbar">
    <button type="button" id="beastPrev">← 上一只</button>
    <span id="beastIndex"></span>
    <button type="button" id="beastNext">下一只 →</button>
  </div>
</dialog>

<script id="catalog-generated-data" type="application/json">${safeJson}</script>
<script>
;(() => {
  const DATA = JSON.parse(document.getElementById('catalog-generated-data').textContent)
  const HEROES = DATA.heroes
  const HERO_BY_ID = new Map(HEROES.map(h => [h.id, h]))
  const MONSTERS = DATA.monsters
  const SCENES = DATA.scenes
  const SHEETS = DATA.monsterSheets
  const el = id => document.getElementById(id)
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
  const norm = s => String(s ?? '').toLowerCase().replace(/[\\s·_：:]/g, '').replaceAll('漂浮灵', '飘浮灵')

  // ---- Hero filters & view ----
  let heroFilter = '全部'
  let heroEl = ''
  let heroView = 'table'
  let visibleHeroIds = HEROES.map(h => h.id)
  let currentHeroIdx = 0
  const heroPage = el('heroPage')
  const heroSearch = el('heroSearch')

  function matchHero(h, word) {
    if (heroFilter !== '全部') {
      if (['蒙德','璃月','稻妻','须弥','枫丹','纳塔','其他'].includes(heroFilter) && h.regionName !== heroFilter) return false
      else if ((heroFilter === '部署' || heroFilter === '守护') && h.kind !== heroFilter) return false
      else if (heroFilter === '终结技' && !h.tags.includes('终结技')) return false
      else if (heroFilter === '原石' && !h.tags.includes('原石')) return false
      else if (heroFilter === '对空' && !h.antiAir) return false
      else if (heroFilter === '留档' && h.status !== 'archived') return false
    }
    if (heroEl && h.elKey !== heroEl) return false
    if (word) {
      const hay = norm([h.id, h.name, h.regionName, h.code, h.kind, h.el, h.weapon, h.role, h.title, h.description, ...h.tags, h.antiAir ? '对空' : '', h.status === 'archived' ? '留档' : ''].join(' '))
      if (!hay.includes(word)) return false
    }
    return true
  }

  function applyHeroFilters() {
    const word = norm(heroSearch.value)
    const matched = new Set()
    visibleHeroIds = []
    for (const h of HEROES) {
      if (matchHero(h, word)) {
        matched.add(h.id)
        visibleHeroIds.push(h.id)
      }
    }
    for (const sec of heroPage.querySelectorAll('section')) {
      let shown = 0
      for (const tr of sec.querySelectorAll('tbody tr')) {
        const ok = matched.has(tr.dataset.id)
        tr.hidden = !ok
        if (ok) shown++
      }
      for (const card of sec.querySelectorAll('.hero-card')) {
        card.hidden = !matched.has(card.dataset.id)
      }
      sec.hidden = !shown
    }
    const activeCnt = HEROES.filter(h => matched.has(h.id) && h.status === 'current').length
    const archCnt = matched.size - activeCnt
    el('heroCount').textContent = matched.size
      ? ('显示 ' + matched.size + ' 名' + (archCnt ? '（现行 ' + activeCnt + ' · 留档 ' + archCnt + '）' : '（现行 ' + activeCnt + '）'))
      : '显示 0 名'
    el('heroReset').hidden = heroFilter === '全部' && !heroEl && !word
    el('empty').hidden = matched.size > 0
    el('print').disabled = !matched.size
    heroPage.classList.toggle('cards', heroView === 'cards')
    for (const b of heroPage.querySelectorAll('.filters button')) b.setAttribute('aria-pressed', String(b.dataset.filter === heroFilter))
    for (const b of heroPage.querySelectorAll('.el-filters button')) b.setAttribute('aria-pressed', String(b.dataset.el === heroEl))
    for (const b of heroPage.querySelectorAll('.view-switch button')) b.setAttribute('aria-pressed', String(b.dataset.hview === heroView))
  }

  for (const b of heroPage.querySelectorAll('.filters button')) {
    b.onclick = () => { heroFilter = b.dataset.filter; applyHeroFilters() }
  }
  for (const b of heroPage.querySelectorAll('.el-filters button')) {
    b.onclick = () => { heroEl = b.dataset.el; applyHeroFilters() }
  }
  for (const b of heroPage.querySelectorAll('.view-switch button')) {
    b.onclick = () => { heroView = b.dataset.hview; applyHeroFilters() }
  }
  for (const b of heroPage.querySelectorAll('.quick-nav button')) {
    b.onclick = () => {
      heroFilter = '全部'; heroEl = ''; heroSearch.value = ''; applyHeroFilters()
      const target = el(b.dataset.jump)
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }
  heroSearch.oninput = applyHeroFilters
  el('heroReset').onclick = () => { heroFilter = '全部'; heroEl = ''; heroSearch.value = ''; applyHeroFilters() }
  el('print').onclick = () => window.print()

  // ---- Hero detail dialog ----
  const sheetDlg = el('sheetDlg')
  function openHeroDialog(id) {
    const list = visibleHeroIds.includes(id) ? visibleHeroIds : HEROES.map(h => h.id)
    currentHeroIdx = Math.max(0, list.indexOf(id))
    const h = HERO_BY_ID.get(list[currentHeroIdx])
    if (!h) return
    const fMeta = DATA.factions.find(f => f.key === h.region)
    sheetDlg.style.setProperty('--shade', fMeta ? fMeta.headBg : '#1c2a3a')
    sheetDlg.style.setProperty('--light', fMeta ? fMeta.accent : '#3b5b6b')
    el('sheetTitle').textContent = h.name + (h.tags.includes('终结技') ? '（终结技）' : '') + (h.role ? ' · ' + h.role : '')
    el('sheetSub').textContent = [h.regionName, h.status === 'archived' ? ('留档（原 ' + (h.origCode || '—') + '）') : h.code, h.el, h.weapon].join('　/　')
    const framesHtml = h.frames.map((f, i) => '<figure><img src="../../assets/' + esc(f.file) + '" alt="' + esc(h.name + ' · ' + f.action) + '"><figcaption><i>' + String(i + 1).padStart(2, '0') + '</i>' + esc(f.action) + '</figcaption></figure>').join('')
    const chips = [
      ['阵营', h.regionName],
      ['解锁', h.status === 'archived' ? ('留档（原 ' + (h.origCode || '—') + '）') : h.code],
      ['类型', h.kind],
      ['元素', h.el],
      ['武器', h.weapon],
      ['对空', h.antiAir ? '可以' : '否'],
      ['上限', h.limit],
      ['原石', h.cost],
      ['冷却', h.cd],
      ['生命', h.hp]
    ]
    if (h.tags.length) chips.push(['标签', h.tags.join(' / ')])
    const chipsHtml = '<div class="chip-grid">' + chips.map(([k, v]) => '<span class="chip"><b>' + esc(k) + '</b>' + esc(v) + '</span>').join('') + '</div>'
    const n = h.notes || {}
    const extras = []
    if (n.tension) extras.push(['战局紧张度', n.tension])
    if (n.odds) extras.push(['产出概率', n.odds])
    if (n.edge) extras.push(['时序与限制', n.edge])
    if (n.play) extras.push(['布阵思路', n.play])
    if (n.art) extras.push(['动作表现', n.art])
    if (n.test) extras.push(['判定示例', n.test])
    if (n.weak) extras.push(['注意', n.weak])
    if (n.note) extras.push(['资料口径', n.note])
    el('sheetBody').innerHTML = '<div class="frames trio">' + framesHtml + '</div>'
      + chipsHtml
      + '<div class="sheetInfo"><p><b>' + esc(h.title) + '</b>' + esc(h.description) + '</p>'
      + extras.map(([k, t]) => '<p><b>' + esc(k) + '</b>' + esc(t) + '</p>').join('')
      + '</div>'
    el('sheetIndex').textContent = (currentHeroIdx + 1) + ' / ' + list.length
    el('sheetPreviewLink').href = '角色动作预览.html#' + h.id
    el('prev').hidden = el('next').hidden = list.length <= 1
    sheetDlg.dataset.list = list.join(',')
    if (!sheetDlg.open) sheetDlg.showModal()
    sheetDlg.scrollTop = 0
  }
  function stepHero(delta) {
    const list = (sheetDlg.dataset.list || '').split(',').filter(Boolean)
    if (!list.length) return
    openHeroDialog(list[(currentHeroIdx + delta + list.length) % list.length])
  }
  heroPage.addEventListener('click', e => {
    const plate = e.target.closest('[data-scene]')
    if (plate) { openScene(plate.dataset.scene, 0); return }
    const trigger = e.target.closest('.identity, .hero-card-btn')
    if (!trigger) return
    const owner = trigger.closest('[data-id]')
    if (owner) openHeroDialog(owner.dataset.id)
  })
  el('prev').onclick = () => stepHero(-1)
  el('next').onclick = () => stepHero(1)

  // ---- Scene preview dialog ----
  const sceneDlg = el('sceneDlg')
  const sceneChapter = el('sceneChapter')
  const sceneImg = el('sceneImg')
  const viewButtonsWrap = sceneDlg.querySelector('.view-buttons')
  let sceneViewIdx = 0

  function viewScene(index) {
    const sc = SCENES.find(s => s.id === sceneChapter.value) || SCENES[0]
    const safeIdx = Math.max(0, Math.min(index, sc.views.length - 1))
    sceneViewIdx = safeIdx
    const v = sc.views[safeIdx]
    sceneDlg.style.setProperty('--shade', sc.shade)
    sceneDlg.style.setProperty('--light', sc.light)
    el('sceneTitle').textContent = sc.title
    sceneDlg.querySelector('.tagline').textContent = sc.place + '  /  5 路 × 9 列  /  ' + sc.chapter
    sceneImg.src = v.src
    sceneImg.alt = sc.alt + '（' + v.label + '）'
    sceneDlg.querySelector('.scenePanel').classList.toggle('grid', !!v.grid)
    viewButtonsWrap.innerHTML = sc.views.map((btn, i) => '<button type="button" data-sv="' + i + '" aria-pressed="' + (i === safeIdx) + '">' + esc(btn.label) + '</button>').join('')
    const dl = el('get-scene')
    dl.href = v.src
    dl.download = v.file
    dl.textContent = v.grid ? '保存背景图' : ('保存' + v.label)
  }
  function openScene(regionId, idx) {
    sceneChapter.value = SCENES.some(s => s.id === regionId) ? regionId : SCENES[0].id
    viewScene(idx || 0)
    if (!sceneDlg.open) sceneDlg.showModal()
    sceneDlg.scrollTop = 0
  }
  sceneChapter.onchange = () => viewScene(0)
  viewButtonsWrap.onclick = e => {
    const b = e.target.closest('[data-sv]')
    if (b) viewScene(+b.dataset.sv)
  }

  // ---- Monster page ----
  const book = el('monsterPage'), chars = el('heroPage'), grid = el('bestiarum')
  const choose = el('specialist'), find = el('monsterSearch'), beastDlg = el('beastDlg')
  const matrix = el('typeGrid')
  const activeHeroList = HEROES.filter(h => h.status === 'current')
  const characterNames = activeHeroList.map(h => h.name)
  const debut = new Map(activeHeroList.map(h => [h.name, h.code]))
  const flyers = new Set(DATA.airHeroes)
  const nonattack = new Set(DATA.nonAttackHeroes)
  const guards = new Set(DATA.guardNames)
  const assistNotes = DATA.assistNotes || {}
  const groups = ['全部', ...new Set(MONSTERS.map(m => m.family))]
  const chapterNames = ['蒙德', '璃月', '稻妻', '须弥', '枫丹', '纳塔']
  const regionName = n => chapterNames[Number(n) - 1] || ''
  const shortName = m => m.family === '大灵显化身' ? m.name.split('·')[0] : m.name.split('·').at(-1).replace(/^愚人众/, '') + (m.id === 'cicinMage' ? '术士' : '')
  const isAir = m => !!m.air || m.family === '飘浮灵'
  const later = (m, hero) => (debut.get(hero) || '') > m.stage

  let chapter = '', currentGroup = '全部', mode = 'info', shown = [], position = 0, comparedHero = null
  const inChapter = m => !chapter || m.chapters.includes(chapter)

  for (const name of characterNames) {
    const n = MONSTERS.filter(m => Object.hasOwn(m.counters, name)).length
    if (n) choose.add(new Option(name + ' · ' + n + ' 种', name))
  }
  el('families').innerHTML = groups.map((g, i) => '<button type="button" aria-pressed="' + (!i) + '">' + esc(g) + '</button>').join('')

  const symbols = {
    good: ['◆', '推荐反制'], late: ['◇', '后续反制'], can: ['●', '可以命中'], assist: ['辅', '仅辅助'], miss: ['—', '无法对空']
  }
  function rating(hero, m) {
    if (Object.hasOwn(m.counters, hero)) return later(m, hero) ? 'late' : 'good'
    if (nonattack.has(hero)) return 'assist'
    if (isAir(m) && !flyers.has(hero)) return 'miss'
    return 'can'
  }
  function against(hero, m) {
    const rank = rating(hero, m)
    const msg = ({
      good: m.counters[hero],
      late: m.counters[hero],
      assist: '本角色没有直接攻击。' + (assistNotes[hero] || '以辅助/产石/承伤为主。'),
      miss: ({ 行秋: '水帘剑有弹道，但不能命中飞行敌人。', 托马: '普通护盾可以保护队友，破盾喷火无法对空。' })[hero] || '这名角色无法直接伤害或控制飞行敌人。',
      can: guards.has(hero) ? '作为守护，只在抵线时按原技能范围命中。' : (isAir(m) ? '具备对空资格，仍须满足原有的射程、目标和触发条件。' : '可以按原有攻击规则命中地面目标。')
    })[rank]
    const upcoming = (debut.get(hero) || '') > m.stage ? '首遇关卡还未解锁此角色，' + debut.get(hero) + ' 起可选。' : ''
    return '<div class="relation"><b>' + esc(hero + ' × ' + shortName(m)) + '　·　' + symbols[rank][1] + '</b><br>' + esc(msg + upcoming) + '</div>'
  }
  function pose(m, action, copy) {
    if (m.images) return '<img aria-hidden="true" loading="lazy" alt="" src="' + esc(m.images[+action]) + '">'
    const sheet = SHEETS[m.sheet]
    if (!sheet) return ''
    const [x, y, w, h] = m.frames[+action]
    const key = 'clip-' + m.id + '-' + copy
    const cut = action && m.mask ? '<path d="' + m.mask + '"/>' : '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'
    const flip = sheet.flip ? ' transform="translate(' + (2 * x + w) + ' 0) scale(-1 1)"' : ''
    return '<svg aria-hidden="true" viewBox="' + x + ' ' + y + ' ' + w + ' ' + h + '"><defs><clipPath id="' + key + '" clipPathUnits="userSpaceOnUse">' + cut + '</clipPath></defs><g' + flip + ' clip-path="url(#' + key + ')"><image href="' + sheet.src + '" width="' + sheet.w + '" height="' + sheet.h + '"/></g></svg>'
  }
  function stats(m) {
    return '<dl class="enemy-stats">' + [['生命', m.hp], m.ward ? ['元素盾', m.ward] : ['护甲', m.armor], ['秒／格', m.pace], m.shot ? ['每枪伤害', m.shot] : ['接触秒伤', m.dps]].map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>'
  }
  function card(m) {
    const picks = Object.keys(m.counters).map(hero => '<button type="button" data-focus="' + esc(hero) + '" class="' + (later(m, hero) ? 'later' : '') + '" aria-pressed="' + (hero === choose.value) + '">' + esc(hero) + (later(m, hero) ? '¹' : '') + '</button>').join('')
    const method = choose.value ? '<p><b>' + esc(choose.value) + '</b>' + esc(m.counters[choose.value]) + '</p>' : '<p><b>反制</b>' + esc(m.weak) + '</p>'
    return '<article class="enemy-card" id="monster-' + m.id + '" data-key="' + m.id + '" style="--tone:' + m.color + '">'
      + '<button type="button" class="enemy-title" aria-haspopup="dialog" aria-label="查看' + esc(m.name) + '详情">'
      + '<span class="beast-meta">' + esc(m.stage) + '　/　' + (m.id === 'cicin' ? '召唤物' : isAir(m) ? '对空' : esc(m.family)) + '</span>'
      + '<b>' + esc(shortName(m)) + '</b><span class="beast-open">双帧与对策　↗</span>'
      + pose(m, mode === 'strike', 'tile') + '</button>'
      + stats(m)
      + '<div class="enemy-copy"><p><b>' + esc(m.skill) + '</b>' + esc(m.rule) + '</p>' + method + '</div>'
      + (picks ? '<div class="responses">' + picks + '</div>' : '')
      + '</article>'
  }
  function drawRelations() {
    const heads = shown.map((m, j) => '<th scope="col"><button type="button" data-mon="' + j + '" aria-label="查看' + esc(m.name) + '">' + pose(m, false, 'head') + '<span>' + esc(shortName(m)) + '</span></button></th>').join('')
    const body = characterNames.map(hero => {
      const cells = shown.map((m, j) => {
        const rank = rating(hero, m), [sym, label] = symbols[rank], txt = hero + ' × ' + m.name + ' · ' + label
        return '<td><button type="button" class="' + rank + '" title="' + esc(txt) + '" aria-label="' + esc(txt) + '" data-hero="' + esc(hero) + '" data-mon="' + j + '">' + sym + '</button></td>'
      }).join('')
      return '<tr class="' + (hero === choose.value ? 'chosen' : '') + '"><th scope="row">' + esc(hero) + '</th>' + cells + '</tr>'
    }).join('')
    const legend = Object.entries(symbols).map(([k, [sym, title]]) => '<span><b class="' + k + '">' + sym + '</b> ' + title + '</span>').join('')
    matrix.innerHTML = '<div class="key">' + legend + '</div><div class="scroll-grid"><table aria-label="六章角色与怪物克制表" style="min-width:' + (116 + shown.length * 64) + 'px"><thead><tr><th scope="col">角色／敌人</th>' + heads + '</tr></thead><tbody>' + body + '</tbody></table></div>'
  }
  function renderMonsters() {
    const word = norm(find.value), hero = choose.value
    shown = MONSTERS.filter(m => {
      if (!inChapter(m)) return false
      if (currentGroup !== '全部' && currentGroup !== m.family) return false
      if (hero && !Object.hasOwn(m.counters, hero)) return false
      const text = [m.name, shortName(m), m.family, m.stage, ...m.chapters.map(regionName), m.skill, m.rule, m.weak, m.detail, m.role, m.timing, m.interrupt, m.form, m.spawn, m.sign, m.draft ? (m.stage < '4-5' ? '雨林' : '沙漠') : '', ...Object.entries(m.counters).flat(), isAir(m) ? '对空飞行弓箭法器' : '地面', m.family === '海乱鬼' ? DATA.sharedKairagi : ''].join(' ')
      return norm(text).includes(word)
    })
    for (const b of el('chapters').children) b.setAttribute('aria-pressed', String(chapter === b.dataset.chapter))
    for (const b of el('families').children) {
      b.hidden = b.textContent !== '全部' && !MONSTERS.some(m => inChapter(m) && m.family === b.textContent)
      b.setAttribute('aria-pressed', String(b.textContent === currentGroup))
    }
    for (const b of el('beastViews').children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    grid.classList.toggle('atlas', mode !== 'info')
    grid.hidden = mode === 'links'
    matrix.hidden = mode !== 'links' || !shown.length
    if (mode === 'links') drawRelations()
    else grid.innerHTML = shown.map(card).join('')
    el('beastHeading').textContent = hero ? hero + ' · 对策' : currentGroup === '全部' ? (chapter ? regionName(chapter) + '怪物' : '全部怪物') : currentGroup
    el('beastCount').textContent = shown.length + ' 种'
    el('resetBeasts').hidden = !chapter && !hero && !word && currentGroup === '全部'
    el('noBeast').hidden = !!shown.length
    el('smGuide').hidden = !shown.some(m => m.draft)
    const notes = []
    if (hero) notes.push('仅列出' + hero + '有明确反制手段的敌人。')
    if (shown.some(m => m.family === '海乱鬼') && currentGroup === '海乱鬼') notes.push(DATA.sharedKairagi)
    if (mode === 'links') notes.push('点符号查看依据。可命中只表示能打到，仍需满足射程、守护触发和关卡解锁条件。')
    else if (mode !== 'info') notes.push('点选怪物可对照行进与出招帧。')
    else if (shown.some(m => Object.keys(m.counters).some(h => later(m, h)))) notes.push('¹ 标记为首遇关卡之后才解锁的补充对策。')
    el('beastTip').textContent = notes.join('　')
    el('beastTip').hidden = !notes.length
    el('print').disabled = !shown.length
    const sceneMap = { '1': 'meadow', '2': 'harbor', '3': 'inazuma', '4': 'forest', '5': 'fontaine', '6': 'natlan' }
    el('previewField').dataset.sceneTarget = sceneMap[chapter || (shown[0] && String(shown[0].chapter)) || '1'] || 'meadow'
  }
  function showMonster(i, hero) {
    comparedHero = hero || null
    if (!shown.length) return
    position = (i + shown.length) % shown.length
    const m = shown[position]
    el('beastTitle').textContent = m.name + ' · ' + m.skill
    el('beastSub').textContent = '首遇 ' + m.stage + '　/　' + m.chapters.map(regionName).join('、') + '　/　' + (m.id === 'cicin' ? '召唤物 · 可近战' : isAir(m) ? '飞行 · 需要对空' : '地面')
    const pair = '<div class="beast-pair" style="--tone:' + m.color + '">' + [false, true].map((action, j) => '<figure class="monster-pose">' + pose(m, action, 'pose' + j) + '<figcaption>' + (action ? '出招' : (isAir(m) || m.id === 'cicin' ? '悬停' : '行进')) + '</figcaption></figure>').join('') + '</div>'
    const counters = Object.entries(m.counters).map(([h, r]) => '<p><b>' + esc(h + (later(m, h) ? '（后续）' : '')) + '</b>' + esc(r) + '</p>').join('')
    const note = m.chapter === 6 ? '<p>' + esc(m.detail) + '</p>'
      : m.draft ? '<p><b>' + esc(m.family) + '</b>' + esc(DATA.sumeruFamilyNote[m.family] || '') + '</p>'
      : m.family === '海乱鬼' ? '<p><b>同伴复仇</b>' + esc(DATA.sharedKairagi) + '</p>'
      : isAir(m) ? '<p><b>飞行规则</b>飞越地面拦截。弓箭、法器、钟离、雷电影和所有守护均可命中。同属性伤害减半。' + (m.id === 'geo' ? '破壳前优先结算岩瓣。' : '') + '</p>' : ''
    const design = m.draft
      ? [[m.sign + ' · ' + m.role, m.timing], ['打断', m.interrupt], ['形态', m.form], ['预警', m.art], ['首遇', m.spawn]].map(([k, t]) => '<p><b>' + esc(k) + '</b>' + esc(t) + '</p>').join('')
      : ''
    beastDlg.style.setProperty('--shade', '#221c38')
    beastDlg.style.setProperty('--light', m.color || '#60417b')
    el('beastBody').innerHTML = pair + stats(m) + '<div class="beast-text">'
      + (comparedHero ? against(comparedHero, m) : '')
      + '<p><b>' + esc(m.skill) + '</b>' + esc(m.rule) + '</p>'
      + design
      + '<p><b class="counter-head">反制时机</b>' + esc(m.weak) + '</p>'
      + (counters ? '<div class="specific">' + counters + '</div>' : '')
      + (m.detail && m.chapter !== 6 ? '<p><b>判定示例</b>' + esc(m.detail) + '</p>' : '')
      + note + '</div>'
    el('beastIndex').textContent = (position + 1) + ' / ' + shown.length
    el('beastPrev').hidden = el('beastNext').hidden = shown.length <= 1
    if (!beastDlg.open) beastDlg.showModal()
    beastDlg.scrollTop = 0
  }

  matrix.onclick = e => {
    const cell = e.target.closest('[data-mon]')
    if (cell) showMonster(+cell.dataset.mon, cell.dataset.hero)
  }
  el('chapters').onclick = e => {
    const b = e.target.closest('button')
    if (b) { chapter = b.dataset.chapter; currentGroup = '全部'; renderMonsters() }
  }
  el('families').onclick = e => {
    const b = e.target.closest('button')
    if (b) { currentGroup = b.textContent; renderMonsters() }
  }
  el('beastViews').onclick = e => {
    const b = e.target.closest('button')
    if (b) { mode = b.dataset.mode; renderMonsters() }
  }
  el('previewField').onclick = () => {
    const t = el('previewField').dataset.sceneTarget || 'meadow'
    const sc = SCENES.find(s => s.id === t) || SCENES[0]
    openScene(sc.id, sc.views.length - 1)
  }
  choose.onchange = () => { currentGroup = '全部'; find.value = ''; renderMonsters() }
  find.oninput = renderMonsters
  el('resetBeasts').onclick = () => { chapter = ''; choose.value = ''; find.value = ''; currentGroup = '全部'; renderMonsters() }
  grid.onclick = e => {
    const pick = e.target.closest('[data-focus]')
    if (pick) { choose.value = pick.dataset.focus === choose.value ? '' : pick.dataset.focus; currentGroup = '全部'; find.value = ''; mode = 'info'; renderMonsters(); book.scrollIntoView({ block: 'start' }); return }
    const tile = e.target.closest('.enemy-card')
    if (tile) showMonster(shown.findIndex(m => m.id === tile.dataset.key))
  }
  el('beastPrev').onclick = () => showMonster(position - 1, comparedHero)
  el('beastNext').onclick = () => showMonster(position + 1, comparedHero)

  // Dialog dismiss & keyboard navigation
  for (const dlg of [sheetDlg, sceneDlg, beastDlg]) {
    dlg.querySelector('.close').onclick = () => dlg.close()
    dlg.addEventListener('click', e => {
      if (e.target !== dlg) return
      const r = dlg.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close()
    })
    dlg.addEventListener('keydown', e => {
      const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (!step || e.target === sceneChapter) return
      e.preventDefault()
      if (dlg === sheetDlg) stepHero(step)
      else if (dlg === beastDlg) showMonster(position + step, comparedHero)
      else {
        const sc = SCENES.find(s => s.id === sceneChapter.value) || SCENES[0]
        viewScene((sceneViewIdx + step + sc.views.length) % sc.views.length)
      }
    })
  }

  // Hash routing
  function route() {
    const h = location.hash
    const isMonster = h === '#monsters' || h === '#sumeru-monsters' || h.startsWith('#monster-')
    for (const dlg of [sheetDlg, sceneDlg, beastDlg]) if (dlg.open) dlg.close()
    if (h === '#sumeru-monsters') chapter = '4'
    book.hidden = !isMonster
    chars.hidden = isMonster
    document.body.classList.toggle('bestiary', isMonster)
    el('heroesTab').setAttribute('aria-pressed', String(!isMonster))
    el('monstersTab').setAttribute('aria-pressed', String(isMonster))
    document.querySelector('h1').textContent = isMonster ? '风起地 · 怪物汇总' : '风起地 · 角色汇总'
    document.title = document.querySelector('h1').textContent
    document.querySelector('header p').textContent = isMonster
      ? ('六章共 ' + DATA.stats.monsters + ' 种　·　' + DATA.stats.families + ' 类怪物')
      : ('六章可用 ' + DATA.stats.current + ' 名　·　' + DATA.stats.deploy + ' 名部署角色与 ' + DATA.stats.guardians + ' 名守护　·　另有 ' + DATA.stats.archived + ' 名留档')

    if (isMonster) {
      if (h.startsWith('#monster-')) {
        chapter = ''; currentGroup = '全部'; choose.value = ''; find.value = ''
        renderMonsters()
        const mid = h.slice('#monster-'.length)
        const idx = shown.findIndex(m => m.id === mid)
        if (idx >= 0) showMonster(idx)
      } else {
        renderMonsters()
      }
      return
    }

    const regionHashMap = {
      '#mond': '蒙德', '#liyue': '璃月', '#inazuma': '稻妻',
      '#sumeru': '须弥', '#fontaine': '枫丹', '#natlan': '纳塔', '#other': '其他'
    }
    if (regionHashMap[h]) { heroFilter = regionHashMap[h]; heroEl = ''; heroSearch.value = '' }
    else if (h === '#heroes' || h === '') { heroFilter = '全部' }
    applyHeroFilters()
    if (h === '#scene') openScene('inazuma', 0)
    else if (h.startsWith('#hero-')) {
      const hid = h.slice('#hero-'.length)
      if (HERO_BY_ID.has(hid)) {
        const target = el('hero-' + hid)
        if (target) target.scrollIntoView({ block: 'center' })
      }
    }
  }
  el('heroesTab').onclick = () => { location.hash = 'heroes' }
  el('monstersTab').onclick = () => { location.hash = 'monsters' }
  addEventListener('hashchange', () => { route(); scrollTo(0, 0) })
  route()
})()
</script>
</html>
`
}

function sync() {
  let preview = fs.readFileSync(files.preview, 'utf8')
  const pdata = JSON.stringify(previewRoster())
  preview = preview.replace(/const roster=\/\* roster:start \*\/[\s\S]*?\/\* roster:end \*\//, () => 'const roster=/* roster:start */' + pdata + '/* roster:end */')
  fs.writeFileSync(files.preview, preview)

  const bundle = summaryData()
  const html = renderSummaryHtml(bundle)
  fs.writeFileSync(files.summary, html)
  console.log(
    'preview', previewRoster().length,
    'summary heroes', bundle.heroes.length,
    '(current', bundle.stats.current, 'archived', bundle.stats.archived + ')',
    'monsters', bundle.monsters.length,
    'scenes', bundle.scenes.length,
    'bytes', Buffer.byteLength(html)
  )
}

if (require.main === module) sync()
module.exports = {
  sync,
  natlanMonsters,
  fontaineMonsters,
  natlanHeroes: () => summaryData().natlanHeroes,
  otherHeroes: () => summaryData().otherHeroes,
  previewRoster,
  summaryData,
  renderSummaryHtml
}
