'use strict'
const mysql = require('mysql2/promise')
const Alliances = require('./alliances')
const gemCost = require('./gemCost')
const { character } = require('./CharacterCatalog')
const { unitLevel } = require('./UnitLevels')
const { starterArmy } = require('./NpcArmy')
const { randomBytes, timingSafeEqual, createHash } = require('node:crypto')
const fs = require('node:fs'),
  path = require('node:path')
const { building, townHallLevels, globals, missions, table } = require('./catalog')
class Store {
  constructor(config) {
    this.config = config
    this.alliances = new Alliances(this)
  }
  async init() {
    const { database, ...options } = this.config.mysql
    if (!/^[a-zA-Z0-9_]+$/.test(database)) throw new Error('Invalid database name')
    const connection = await mysql.createConnection(options)
    try {
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`)
    } finally {
      await connection.end()
    }
    this.pool = mysql.createPool({ ...options, database, connectionLimit: 8, queueLimit: 128 })
    await this.pool.query(
      `CREATE TABLE IF NOT EXISTS accounts (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, token VARCHAR(64) NOT NULL UNIQUE, state JSON NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`
    )
    await this.pool.query(
      `CREATE TABLE IF NOT EXISTS home_turns (account_id INT UNSIGNED NOT NULL, session_id CHAR(32) NOT NULL, turn INT NOT NULL, digest CHAR(64) NOT NULL, PRIMARY KEY(account_id,session_id,turn), FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE)`
    )
    await this.pool.query(
      `CREATE TABLE IF NOT EXISTS global_chat (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, account_id INT UNSIGNED NOT NULL, message TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE)`
    )
    await this.pool.query(
      `CREATE TABLE IF NOT EXISTS avatar_stream (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, account_id INT UNSIGNED NOT NULL, type INT NOT NULL, state JSON NOT NULL, removed BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE)`
    )
    await this.alliances.init()
  }
  async avatarHistory(accountId) {
    const [rows] = await this.pool.execute(
      'SELECT id,type,state,TIMESTAMPDIFF(SECOND,created_at,CURRENT_TIMESTAMP) AS age FROM avatar_stream WHERE account_id=? AND removed=FALSE ORDER BY id DESC LIMIT 100',
      [accountId]
    )
    return rows.reverse().map((row) => ({
      ...(typeof row.state === 'string' ? JSON.parse(row.state) : row.state),
      id: row.id,
      type: row.type,
      ageSeconds: Math.max(0, row.age),
      removed: false
    }))
  }

  async removeAvatarEntry(accountId, entryId) {
    const [result] = await this.pool.execute(
      'UPDATE avatar_stream SET removed=TRUE WHERE account_id=? AND id=? AND removed=FALSE',
      [accountId, entryId]
    )
    return result.affectedRows > 0
  }

  async avatarRankings() {
    const [rows] = await this.pool.query(
      `SELECT id,state FROM accounts ORDER BY CAST(JSON_UNQUOTE(JSON_EXTRACT(state,'$.score')) AS SIGNED) DESC,id LIMIT 200`
    )
    return Promise.all(
      rows.map(async (row, index) => {
        const account = this.parse(row)
        const membership = await this.alliances.membership(account.id)
        const alliance = membership
          ? {
              highId: 0,
              lowId: membership.lowId,
              name: membership.name,
              badgeDataId: membership.badgeDataId
            }
          : null
        return {
          highId: 0,
          lowId: account.id,
          name: account.name,
          order: index + 1,
          score: account.score,
          level: account.level,
          home: { highId: 0, lowId: account.id },
          alliance
        }
      })
    )
  }

  async globalChat(account, message) {
    if (typeof message !== 'string' || !message.trim() || Buffer.byteLength(message, 'utf8') > 2000)
      throw new Error('Invalid chat message')
    const [result] = await this.pool.execute(
      'INSERT INTO global_chat(account_id,message) VALUES(?,?)',
      [account.id, message]
    )
    return {
      id: result.insertId,
      message,
      name: account.name,
      level: account.level,
      accountLowId: account.id,
      homeLowId: account.id
    }
  }
  parse(row) {
    if (!row) return null
    return {
      id: row.id,
      token: row.token,
      ...(typeof row.state === 'string' ? JSON.parse(row.state) : row.state)
    }
  }
  async login(high, low, token) {
    if (high !== 0) throw new Error('Unsupported account high ID')
    if (!Number.isInteger(low) || low < 0) throw new Error('Invalid account low ID')
    if (low > 0) {
      const [rows] = await this.pool.execute('SELECT * FROM accounts WHERE id=?', [low])
      const account = this.parse(rows[0])
      if (
        !account ||
        typeof token !== 'string' ||
        Buffer.byteLength(token) !== Buffer.byteLength(account.token) ||
        !timingSafeEqual(Buffer.from(token), Buffer.from(account.token))
      )
        throw new Error('Invalid account credentials')
      return this.refresh(account.id)
    }
    if (token) {
      const [rows] = await this.pool.execute('SELECT * FROM accounts WHERE token=?', [token])
      if (!rows[0] || rows[0].token !== token) throw new Error('Unknown account token')
      return this.refresh(rows[0].id)
    }
    const defaults = this.config.defaults,
      legacy = JSON.parse(fs.readFileSync(path.join(__dirname, 'legacy-config.json')))
    const village = JSON.parse(legacy.townhall)
    for (const key of ['buildings', 'traps', 'decos']) {
      for (const object of village[key] || []) object.uid = randomBytes(12).toString('hex')
    }
    const state = {
      name: defaults.name,
      level: defaults.level,
      experience: 0,
      diamonds: defaults.diamonds,
      gold: defaults.gold,
      elixir: defaults.elixir,
      score: 0,
      village,
      upgrades: {},
      army: starterArmy(),
      lastSaved: Date.now()
    }
    const newToken = randomBytes(24).toString('hex')
    const [result] = await this.pool.execute('INSERT INTO accounts(token,state) VALUES(?,?)', [
      newToken,
      JSON.stringify(state)
    ])
    return { id: result.insertId, token: newToken, ...state }
  }
  async transaction(id, operation) {
    const c = await this.pool.getConnection()
    try {
      await c.beginTransaction()
      const [rows] = await c.execute('SELECT * FROM accounts WHERE id=? FOR UPDATE', [id])
      const account = this.parse(rows[0])
      if (!account) throw new Error('Account missing')
      if (!Array.isArray(account.army)) account.army = starterArmy()
      for (const key of ['buildings', 'traps', 'decos']) {
        for (const object of account.village[key] || [])
          object.uid ||= randomBytes(12).toString('hex')
      }
      settle(account)
      const result = await operation(account, c)
      account.alliance = await this.alliances.membership(account.id, c)
      const completed = new Set(account.completedMissions || [])
      if (completed.has(21000009)) {
        if (account.name) completed.add(21000010)
        const townHall = account.village.buildings.find((b) => b.data === 1000001)
        if (completed.has(21000010) && townHall?.lvl >= 1) completed.add(21000011)
      }
      account.completedMissions = [...completed]
      account.rewardedMissions ||= []
      for (const missionId of completed) {
        if (account.rewardedMissions.includes(missionId)) continue
        awardExperience(account, Number(missions[missionId - 21000000]?.RewardXP || 0))
        account.rewardedMissions.push(missionId)
      }
      const { id: ignored, token, ...state } = account
      account.lastSaved = Date.now()
      state.lastSaved = account.lastSaved
      await c.execute('UPDATE accounts SET state=? WHERE id=?', [JSON.stringify(state), id])
      await c.commit()
      return { account, result }
    } catch (e) {
      await c.rollback()
      throw e
    } finally {
      c.release()
    }
  }
  async changeAvatarName(id, name, nameSetByUser) {
    if (nameSetByUser !== 0 && nameSetByUser !== 1)
      throw new Error('Invalid name-set-by-user flag')
    if (typeof name !== 'string' || !name.trim() ||
        Buffer.byteLength(name, 'utf8') > 64 || /\p{Cc}/u.test(name)) {
      throw new Error('Invalid avatar name')
    }
    return this.transaction(id, async (account) => {
      account.name = name.trim()
      account.nameSetByUser = nameSetByUser
      if (nameSetByUser === 1) account.serverCommandId = (account.serverCommandId || 0) + 1
    })
  }
  async refresh(id) {
    return (await this.transaction(id, async () => {})).account
  }
  async turn(id, session, turn, raw, commands) {
    const digest = createHash('sha256').update(raw).digest('hex')
    return this.transaction(id, async (account, c) => {
      const [rows] = await c.execute(
        'SELECT digest FROM home_turns WHERE account_id=? AND session_id=? AND turn=?',
        [id, session, turn]
      )
      if (rows.length) {
        if (rows[0].digest !== digest) throw new Error('Conflicting duplicate turn')
        return { duplicate: true }
      }
      const troopRequests = []
      for (const command of commands) {
        try {
          if (command.type === 511) {
            const request = await this.alliances.requestTroopsInTurn(account, c, Date.now(), true)
            if (request) troopRequests.push(request)
          } else apply(account, command)
        } catch (error) {
          //The client can enqueue a failed attempt before its free-worker command.
          if (error.message !== 'All builders are busy') throw error
        }
      }
      await c.execute('INSERT INTO home_turns VALUES(?,?,?,?)', [id, session, turn, digest])
      await c.execute('DELETE FROM home_turns WHERE account_id=? AND session_id=? AND turn<?', [
        id,
        session,
        turn - 2000
      ])
      return { duplicate: false, troopRequests }
    })
  }
  async close() {
    await this.pool?.end()
  }
}
const experienceLevels = table('experience_levels')
function awardExperience(a, points) {
  a.experience = (a.experience || 0) + points
  a.level ||= 1
  let threshold = Number(experienceLevels.find((row) => Number(row.Name) === a.level)?.ExpPoints)
  while (threshold > 0 && a.experience >= threshold) {
    a.experience -= threshold
    a.level += 1
    threshold = Number(experienceLevels.find((row) => Number(row.Name) === a.level)?.ExpPoints)
  }
}
function finishBuilding(a, b, targetLevel) {
  const row = building(b.data)?.levels[targetLevel]
  awardExperience(a, Math.floor(Math.sqrt(row?.seconds || 0)))
  b.lvl = targetLevel
}
function settle(a, now = Date.now()) {
  for (const object of a.village.buildings) {
    const row = building(object.data)?.levels[object.lvl]
    const rate = Number(row?.ResourcePerHour)
    const maximum = Number(row?.ResourceMax)
    if (object.locked || object.lvl < 0 || !(rate > 0) || !(maximum > 0)) continue
    const duration = Math.floor(3600 * maximum / rate)
    const remaining = Math.min(duration, Math.max(0, Number(object.res_time ?? duration)))
    object.productionEndsAt ??= (a.lastSaved ?? now) + remaining * 1000
    object.res_time = Math.max(0, Math.ceil((object.productionEndsAt - now) / 1000))
  }

  if (a.research && a.research.endsAt <= now) {
    a.unitLevels ||= {}
    a.unitLevels[a.research.dataId] = a.research.targetLevel
    const troop = a.army?.find((unit) => unit.dataId === a.research.dataId)
    if (troop) troop.level = a.research.targetLevel
    delete a.research
  }
  a.trainingQueue ||= []
  a.army ||= []
  for (const unit of a.trainingQueue) {
    if (unit.endsAt > now) continue
    let troop = a.army.find((t) => t.dataId === unit.dataId)
    if (!troop) {
      troop = { dataId: unit.dataId, level: unit.level, count: 0 }
      a.army.push(troop)
    }
    troop.count += 1
  }
  a.trainingQueue = a.trainingQueue.filter((u) => u.endsAt > now)
  a.obstacleClears ||= []
  for (const clearing of a.obstacleClears) {
    if (clearing.endsAt > now) continue
    const index = a.village.obstacles.findIndex(
      (o) => o.data === clearing.data && o.x === clearing.x && o.y === clearing.y
    )
    if (index >= 0) {
      a.village.obstacles.splice(index, 1)
      awardExperience(a, Math.floor(Math.sqrt(clearing.seconds)))
      const row = table('obstacles')[clearing.data - 8000000]
      const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[row.LootResource]
      if (key) a[key] += Number(row.LootCount || 0)
    }
  }
  a.obstacleClears = a.obstacleClears.filter((c) => c.endsAt > now)
  for (const [key, u] of Object.entries(a.upgrades)) {
    if (u.endsAt <= now) {
      const b = a.village.buildings[Number(key)]
      if (b) finishBuilding(a, b, u.targetLevel)
      delete a.upgrades[key]
    }
  }
}
function home(a, now = Date.now()) {
  const v = structuredClone(a.village)
  for (const [key, u] of Object.entries(a.upgrades))
    v.buildings[Number(key)].const_t = Math.max(1, Math.ceil((u.endsAt - now) / 1000))
  for (const clearing of a.obstacleClears || []) {
    const obstacle = v.obstacles.find(
      (o) => o.data === clearing.data && o.x === clearing.x && o.y === clearing.y
    )
    if (obstacle) obstacle.clear_t = Math.max(1, Math.ceil((clearing.endsAt - now) / 1000))
  }
  for (let index = 0; index < v.buildings.length; index++) {
    const object = v.buildings[index]
    delete object.uid
    if (object.productionEndsAt != null) {
      object.res_time = Math.max(0, Math.ceil((object.productionEndsAt - now) / 1000))
      delete object.productionEndsAt
    }
    const name = building(object.data)?.name
    if (name === 'Alliance Castle') {
      delete object.unit_req_time
      const cooldownMs = Number(globals.ALLIANCE_TROOP_REQUEST_COOLDOWN) * 1000
      const remaining = a.lastTroopRequest == null ? 0 : a.lastTroopRequest + cooldownMs - now
      if (!object.locked && object.lvl >= 0 && remaining > 0)
        object.unit_req_time = Math.ceil(remaining / 1000)
    }
    if (name === 'Barrack') {
      const queue = (a.trainingQueue || []).filter(
        (unit) => unit.barrack === index && unit.endsAt > now
      )
      const slots = []
      for (const unit of queue) {
        const last = slots.at(-1)
        if (last?.id === unit.dataId) last.cnt += 1
        else slots.push({ id: unit.dataId, cnt: 1 })
      }
      object.unit_prod = { slots }
      if (queue.length) object.unit_prod.t = Math.max(1, Math.ceil((queue[0].endsAt - now) / 1000))
    }
    if (name === 'Laboratory') {
      object.unit_upg = {}
      if (a.research?.laboratory === index && a.research.endsAt > now) {
        object.unit_upg.id = a.research.dataId
        object.unit_upg.t = Math.max(1, Math.ceil((a.research.endsAt - now) / 1000))
      }
    }
  }
  for (const object of [...(v.traps || []), ...(v.decos || [])]) delete object.uid
  return v
}
function getObject(a, id) {
  if (!Number.isInteger(id) || id < 500000000 || id >= 501000000)
    throw new Error('Invalid building object ID')
  const index = id - 500000000
  const b = a.village.buildings[index]
  if (!b) throw new Error('Building not found')
  return { index, b, catalog: building(b.data) }
}
function charge(a, resource, cost) {
  const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[resource]
  if (!key || !Number.isSafeInteger(cost) || cost < 0 || a[key] < cost)
    throw new Error('Insufficient resources')
  a[key] -= cost
}
function resourceCapacity(a, resource) {
  const field = resource === 'gold' ? 'MaxStoredGold' : 'MaxStoredElixir'
  return a.village.buildings.reduce((sum, storage) => {
    if (storage.locked || storage.lvl < 0) return sum
    return sum + Number(building(storage.data)?.levels[storage.lvl]?.[field] || 0)
  }, 0)
}

function resourceGemCost(amount) {
  const thresholds = [100, 1000, 10000, 100000, 1000000, 10000000]
  const upper = thresholds.findIndex((threshold) => amount < threshold)
  if (upper === 0) return globals.RESOURCE_DIAMOND_COST_100
  const index = upper < 0 ? thresholds.length - 1 : upper
  const low = thresholds[index - 1]
  const high = thresholds[index]
  const lowCost = globals['RESOURCE_DIAMOND_COST_' + low]
  const highCost = globals['RESOURCE_DIAMOND_COST_' + high]
  return lowCost + Math.round((amount - low) * (highCost - lowCost) / (high - low))
}

function validatePlacement(a, row, x, y, moving = null) {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x + Number(row.Width) > 44 ||
    y + Number(row.Height) > 44
  ) {
    throw new Error('Building outside village')
  }
  for (const other of [
    ...a.village.buildings,
    ...(a.village.obstacles || []),
    ...(a.village.traps || []),
    ...(a.village.decos || [])
  ]) {
    if (other === moving) continue
    const data =
      other.data >= 18000000
        ? table('decos')[other.data - 18000000]
        : other.data >= 12000000
          ? table('traps')[other.data - 12000000]
          : other.data >= 8000000
            ? table('obstacles')[other.data - 8000000]
            : building(other.data)?.levels[Math.max(0, other.lvl)]
    if (!data) continue
    if (
      x < other.x + Number(data.Width) &&
      x + Number(row.Width) > other.x &&
      y < other.y + Number(data.Height) &&
      y + Number(row.Height) > other.y
    ) {
      throw new Error('Buildings overlap')
    }
  }
}
function checkBuilder(a, seconds) {
  const workers = Math.max(
    1,
    a.village.buildings.filter((b) => building(b.data)?.name === 'Worker Building' && b.lvl >= 0)
      .length
  )
  if (seconds > 0 && Object.keys(a.upgrades).length + (a.obstacleClears || []).length >= workers)
    throw new Error('All builders are busy')
}
function removeBuilding(account, index) {
  account.village.buildings.splice(index, 1)
  account.upgrades = Object.fromEntries(
    Object.entries(account.upgrades)
      .filter(([key]) => Number(key) !== index)
      .map(([key, value]) => [Number(key) > index ? Number(key) - 1 : key, value])
  )
  account.trainingQueue = (account.trainingQueue || [])
    .filter((unit) => unit.barrack !== index)
    .map((unit) => ({ ...unit, barrack: unit.barrack > index ? unit.barrack - 1 : unit.barrack }))
  if (account.research?.laboratory > index) account.research.laboratory -= 1
}

function apply(a, c, now = Date.now()) {
  if (c.type === 518) {
    const resource = { 3000001: 'gold', 3000002: 'elixir' }[c.resourceDataId]
    if (!resource || !Number.isSafeInteger(c.amount) || c.amount < 1)
      throw new Error('Invalid resource purchase')
    if (c.amount > resourceCapacity(a, resource) - a[resource])
      throw new Error('Resource purchase exceeds storage capacity')
    if (c.command && ![500, 502, 507, 508, 510, 512, 516, 520].includes(c.command.type))
      throw new Error('Invalid follow-up resource command')

    if (!c.command) {
      charge(a, 'Diamonds', resourceGemCost(c.amount))
      a[resource] += c.amount
      return
    }

    // Commit the purchase only if its follow-up action succeeds.
    const updated = structuredClone(a)
    charge(updated, 'Diamonds', resourceGemCost(c.amount))
    updated[resource] += c.amount
    apply(updated, c.command, now)
    Object.assign(a, updated)
    return
  }
  if (c.type === 506) {
    const index = c.buildingUid
      ? a.village.buildings.findIndex((object) => object.uid === c.buildingUid)
      : c.id - 500000000
    const object = a.village.buildings[index]
    if (!object || object.locked || object.lvl < 0 || a.upgrades?.[index])
      throw new Error('Resource producer unavailable')
    const row = building(object.data)?.levels[object.lvl]
    const resource = { Gold: 'gold', Elixir: 'elixir' }[row?.ProducesResource]
    if (!resource || !(Number(row.ResourcePerHour) > 0))
      throw new Error('Resource producer unavailable')
    const capacity = resourceCapacity(a, resource)
    if (capacity > 0 && a[resource] >= capacity) return
    const rate = Number(row.ResourcePerHour)
    const maximum = Number(row.ResourceMax)
    const duration = Math.floor(3600 * maximum / rate)
    const remaining = Math.max(0, Math.ceil(((object.productionEndsAt ??
      (now + Number(object.res_time ?? duration) * 1000)) - now) / 1000))
    const elapsed = Math.max(0, duration - remaining)
    const hours = Math.floor(elapsed / 3600)
    const minutes = Math.floor((elapsed % 3600) / 60)
    const seconds = elapsed % 60
    const available = remaining === 0 ? maximum :
      hours * rate + Math.floor(minutes * rate / 60) + Math.floor(seconds * rate / 3600)
    const collected = Math.min(available, Math.max(0, capacity - a[resource]))
    a[resource] += collected
    if (collected > 0) {
      const stored = available - collected
      const storedHours = Math.floor(stored / rate)
      const storedMinutes = Math.floor((stored % rate) * 60 / rate)
      const storedSeconds = Math.floor((stored % rate - Math.floor(storedMinutes * rate / 60)) * 3600 / rate)
      object.res_time = Math.max(0, duration - storedHours * 3600 - storedMinutes * 60 - storedSeconds)
      object.productionEndsAt = now + object.res_time * 1000
    }
    return
  }

  if (
    (c.type === 501 || c.type === 503) &&
    ((c.id >= 504000000 && c.id < 505000000) || (c.id >= 506000000 && c.id < 507000000))
  ) {
    const trap = c.id < 505000000
    const base = trap ? 504000000 : 506000000
    const objects = trap ? a.village.traps : a.village.decos
    const index = c.placeableUid
      ? objects.findIndex((object) => object.uid === c.placeableUid)
      : c.id - base
    if (c.placeableUid && index < 0) return
    const object = objects[index]
    if (!object) throw new Error('Invalid placeable object ID')
    const row = table(trap ? 'traps' : 'decos')[object.data - (trap ? 12000000 : 18000000)]
    if (c.type === 501) {
      validatePlacement(a, row, c.x, c.y, object)
      object.x = c.x
      object.y = c.y
    } else {
      const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[row.BuildResource]
      if (key) a[key] += Math.floor(Number(row.BuildCost) / 5)
      objects.splice(index, 1)
    }
    return
  }
  if (c.type === 510 || c.type === 512) {
    const trap = c.type === 510
    const base = trap ? 12000000 : 18000000
    const rows = table(trap ? 'traps' : 'decos')
    const row = rows[c.dataId - base]
    if (!row || !Number.isInteger(c.dataId)) throw new Error('Unknown placeable data ID')
    const objects = trap ? (a.village.traps ||= []) : (a.village.decos ||= [])
    const count = objects.filter((object) => object.data === c.dataId).length
    const townHall = a.village.buildings.find(
      (object) => building(object.data)?.name === 'Town Hall'
    )
    const maximum = trap
      ? Number(townHallLevels[Math.max(0, townHall?.lvl ?? 0)]?.[row.Name] || 0)
      : Number(row.MaxCount)
    if (count >= maximum) throw new Error('Placeable count limit reached')
    if (!trap && (a.level || 1) < Number(row.RequiredExpLevel || 0))
      throw new Error('Experience level too low')
    validatePlacement(a, row, c.x, c.y)
    charge(a, row.BuildResource, Number(row.BuildCost))
    objects.push({ uid: randomBytes(12).toString('hex'), data: c.dataId, x: c.x, y: c.y })
    return
  }
  if (c.buildingUid) {
    const index = a.village.buildings.findIndex((object) => object.uid === c.buildingUid)
    if (index < 0) return
    c = { ...c, id: 500000000 + index }
  }
  if (c.type === 503) {
    const { index, b, catalog } = getObject(a, c.id)
    if (!catalog || b.locked || catalog.name === 'Worker Building') return
    const row = catalog.levels[Math.max(0, b.lvl)]
    if (
      row.CanNotSellLast === 'true' &&
      a.village.buildings.filter((object) => object.data === b.data).length <= 1
    )
      return
    if (
      a.research?.laboratory === index ||
      (a.trainingQueue || []).some((unit) => unit.barrack === index)
    )
      return
    if (catalog.name === 'Troop Housing' && (a.army || []).some((unit) => unit.count > 0)) return
    const job = a.upgrades[index]
    const refund =
      b.lvl < 0
        ? (job?.cost ?? Number(row.BuildCost))
        : Math.floor(Number(row.BuildCost) / 5) + (job?.cost || 0)
    const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[
      job?.resource || row.BuildResource
    ]
    if (key) a[key] += refund
    removeBuilding(a, index)
    return
  }
  if (c.type === 505) {
    if (c.id >= 503000000 && c.id < 504000000) {
      const obstacle = c.obstacle || a.village.obstacles[c.id - 503000000]
      if (!obstacle) return
      const index = (a.obstacleClears || []).findIndex(
        (job) => job.data === obstacle.data && job.x === obstacle.x && job.y === obstacle.y
      )
      if (index < 0) return
      const row = table('obstacles')[obstacle.data - 8000000]
      const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[row.ClearResource]
      if (key) a[key] += Number(row.ClearCost)
      a.obstacleClears.splice(index, 1)
      return
    }
    const { index, b } = getObject(a, c.id)
    const job = a.upgrades[index]
    if (!job) return
    const row = building(b.data)?.levels[job.targetLevel]
    const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[
      job.resource || row.BuildResource
    ]
    if (key) a[key] += job.cost ?? Number(row.BuildCost)
    delete a.upgrades[index]
    delete b.const_t
    if (b.lvl < 0) removeBuilding(a, index)
    return
  }
  if ([515, 516, 517].includes(c.type)) {
    const { index, b, catalog } = getObject(a, c.id)
    if (catalog?.name !== 'Laboratory' || b.lvl < 0 || a.upgrades[index]) return
    settle(a, now)
    if (c.type === 516) {
      if (a.research) return
      const level = unitLevel(a, c.dataId)
      const row = character(c.dataId, level)
      if (!row || !character(c.dataId, level + 1)) return
      if (Number(row.LaboratoryLevel) > b.lvl + 1) return
      const barracks = a.village.buildings.filter(
        (buildingObject) => building(buildingObject.data)?.name === 'Barrack'
      )
      if (!barracks.some((barrack) => barrack.lvl + 1 >= Number(row.BarrackLevel))) return
      const cost = Number(row.UpgradeCost)
      charge(a, row.UpgradeResource, cost)
      a.research = {
        laboratory: index,
        dataId: c.dataId,
        targetLevel: level + 1,
        cost,
        resource: row.UpgradeResource,
        endsAt: now + Number(row.UpgradeTimeH) * 3600000
      }
    } else if (a.research?.laboratory === index) {
      if (c.type === 515) {
        const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[a.research.resource]
        if (key) a[key] += a.research.cost
        delete a.research
      } else {
        charge(a, 'Diamonds', gemCost(Math.max(0, Math.ceil((a.research.endsAt - now) / 1000))))
        a.research.endsAt = now
        settle(a, now)
      }
    }
    return
  }
  if (c.type === 509) {
    const { index, catalog } = getObject(a, c.id)
    if (catalog?.name !== 'Barrack') return
    if (!Number.isInteger(c.count) || c.count < 1 || c.count > 100)
      throw new Error('Invalid training cancellation')
    settle(a, now)
    for (let i = 0; i < c.count; i++) {
      const position = a.trainingQueue.findLastIndex(
        (unit) => unit.barrack === index && unit.dataId === c.dataId
      )
      if (position < 0) break
      const unit = a.trainingQueue[position]
      const row = character(unit.dataId, unit.level)
      const previous = a.trainingQueue
        .slice(0, position)
        .filter((u) => u.barrack === index)
        .at(-1)
      const duration = unit.endsAt - Math.max(now, previous?.endsAt || now)
      a.trainingQueue.splice(position, 1)
      for (let j = position; j < a.trainingQueue.length; j++) {
        if (a.trainingQueue[j].barrack === index) a.trainingQueue[j].endsAt -= Math.max(0, duration)
      }
      const key = { Gold: 'gold', Elixir: 'elixir', Diamonds: 'diamonds' }[
        unit.resource || row.TrainingResource
      ]
      if (key) a[key] += unit.cost ?? Number(row.TrainingCost)
    }
    return
  }
  if (c.type === 513) {
    const { index, catalog } = getObject(a, c.id)
    if (catalog?.name !== 'Barrack') return
    settle(a, now)
    const queue = a.trainingQueue.filter((unit) => unit.barrack === index)
    if (!queue.length) return
    const remaining = Math.max(...queue.map((unit) => unit.endsAt)) - now
    charge(a, 'Diamonds', gemCost(Math.ceil(remaining / 1000)))
    for (const unit of queue) unit.endsAt = now
    settle(a, now)
    return
  }
  if (c.type === 508) {
    const { index, b, catalog } = getObject(a, c.id)
    const level = unitLevel(a, c.dataId)
    const row = character(c.dataId, level)
    if (catalog?.name !== 'Barrack' || b.lvl < 0 || a.upgrades[index]) return
    if (!row || !Number.isInteger(c.count) || c.count < 1 || c.count > 100)
      throw new Error('Invalid training request')
    if (Number(row.BarrackLevel) > b.lvl + 1) return
    a.trainingQueue ||= []
    if (a.trainingQueue.length + c.count > 200) return
    charge(a, row.TrainingResource, Number(row.TrainingCost) * c.count)
    let endsAt = Math.max(
      now,
      ...a.trainingQueue.filter((u) => u.barrack === index).map((u) => u.endsAt)
    )
    for (let i = 0; i < c.count; i++) {
      endsAt += Number(row.TrainingTime) * 1000
      a.trainingQueue.push({
        barrack: index,
        dataId: c.dataId,
        level,
        endsAt,
        cost: Number(row.TrainingCost),
        resource: row.TrainingResource
      })
    }
    return
  }
  if (c.type === 521) {
    settle(a, now)
    let jobs = [
      ...Object.entries(a.upgrades).map(([index, job]) => ({ ...job, index })),
      ...(a.obstacleClears || []).map((job) => ({ ...job, obstacle: true }))
    ].sort((x, y) => x.endsAt - y.endsAt)
    const workers = Math.max(
      1,
      a.village.buildings.filter((b) => building(b.data)?.name === 'Worker Building' && b.lvl >= 0)
        .length
    )
    while (jobs.length >= workers) {
      const job = jobs[0]
      charge(a, 'Diamonds', gemCost(Math.max(0, Math.ceil((job.endsAt - now) / 1000))))
      if (job.obstacle) {
        const clearing = a.obstacleClears.find((o) => o.x === job.x && o.y === job.y)
        clearing.endsAt = now
        settle(a, now)
      } else {
        finishBuilding(a, a.village.buildings[Number(job.index)], job.targetLevel)
        delete a.upgrades[job.index]
      }
      jobs = jobs.filter((entry) => entry !== job && entry.endsAt > now)
    }
    if (c.command) apply(a, c.command, now)
    return
  }
  if (c.type === 514) {
    const obstacle = c.obstacle
      ? a.village.obstacles.find(
          (o) => o.data === c.obstacle.data && o.x === c.obstacle.x && o.y === c.obstacle.y
        )
      : a.village.obstacles[c.id - 503000000]
    if (c.obstacle && !obstacle) return
    if (!obstacle) throw new Error('Invalid obstacle object ID')
    const clearing = (a.obstacleClears || []).find(
      (o) => o.data === obstacle.data && o.x === obstacle.x && o.y === obstacle.y
    )
    if (!clearing) return
    charge(a, 'Diamonds', gemCost(Math.max(0, Math.ceil((clearing.endsAt - now) / 1000))))
    clearing.endsAt = now
    settle(a, now)
    return
  }
  if (c.type === 520) {
    const { index, b, catalog } = getObject(a, c.id)
    if (!b.locked) return
    const row = catalog.levels[0]
    checkBuilder(a, row.seconds)
    charge(a, row.BuildResource, Number(row.BuildCost))
    delete b.locked
    if (row.seconds > 0) {
      b.lvl = -1
      a.upgrades[index] = {
        targetLevel: 0,
        startedAt: now,
        endsAt: now + row.seconds * 1000,
        construction: true
      }
    }
    return
  }
  if (c.type === 507) {
    const index = c.obstacle
      ? a.village.obstacles.findIndex(
          (o) => o.data === c.obstacle.data && o.x === c.obstacle.x && o.y === c.obstacle.y
        )
      : c.id - 503000000
    if (c.obstacle && index < 0) return
    const obstacle = a.village.obstacles[index]
    if (!Number.isInteger(index) || index < 0 || !obstacle)
      throw new Error('Invalid obstacle object ID')
    const row = table('obstacles')[obstacle.data - 8000000]
    if (!row) throw new Error('Unknown obstacle')
    a.obstacleClears ||= []
    if (a.obstacleClears.some((o) => o.x === obstacle.x && o.y === obstacle.y)) return
    checkBuilder(a, Number(row.ClearTimeSeconds))
    charge(a, row.ClearResource, Number(row.ClearCost))
    const seconds = Number(row.ClearTimeSeconds)
    a.obstacleClears.push({ ...obstacle, seconds, endsAt: now + seconds * 1000 })
    return
  }
  if (c.type === 519) {
    const index = c.missionDataId - 21000000
    if (!Number.isInteger(index) || index < 0 || !missions[index])
      throw new Error('Invalid mission data ID')
    // This acknowledges a native tutorial state change; it is not proof of a
    // completed battle/mission and must not grant loot or completion flags.
    a.tutorialAcknowledgements ||= []
    if (!a.tutorialAcknowledgements.includes(c.missionDataId))
      a.tutorialAcknowledgements.push(c.missionDataId)
    return
  }
  if (c.type === 504) {
    const { index, b } = getObject(a, c.id)
    const construction = a.upgrades[index]
    if (!construction) return
    const remaining = Math.max(0, Math.ceil((construction.endsAt - now) / 1000))
    charge(a, 'Diamonds', gemCost(remaining))
    finishBuilding(a, b, construction.targetLevel)
    delete b.const_t
    delete a.upgrades[index]
    return
  }
  if (c.type === 500) {
    const catalog = building(c.dataId)
    if (!catalog || !Number.isSafeInteger(c.dataId)) throw new Error('Unknown building data ID')
    const row = catalog.levels[0]
    const th = a.village.buildings.find((b) => building(b.data)?.name === 'Town Hall')
    const hall = townHallLevels[Math.max(0, th?.lvl ?? 0)]
    const maximum = Number(hall?.[catalog.name] || 0)
    const existing = a.village.buildings.filter((b) => b.data === c.dataId).length
    if (existing >= maximum) throw new Error('Town Hall building limit reached')
    if (Number(row.TownHallLevel) > Number(th?.lvl ?? 0) + 1)
      throw new Error('Town Hall level too low')
    validatePlacement(a, row, c.x, c.y)
    checkBuilder(a, row.seconds)
    const workerCostKey = [
      'WORKER_COST_2ND',
      'WORKER_COST_3RD',
      'WORKER_COST_4TH',
      'WORKER_COST_5TH'
    ][existing - 1]
    const cost = catalog.name === 'Worker Building' ? globals[workerCostKey] : Number(row.BuildCost)
    charge(a, row.BuildResource, cost)
    const index = a.village.buildings.length
    a.village.buildings.push({
      uid: randomBytes(12).toString('hex'),
      data: c.dataId,
      lvl: row.seconds > 0 ? -1 : 0,
      x: c.x,
      y: c.y
    })
    if (row.seconds > 0) {
      a.upgrades[index] = {
        targetLevel: 0,
        startedAt: now,
        endsAt: now + row.seconds * 1000,
        resource: row.BuildResource,
        cost,
        construction: true
      }
    }
    return
  }
  if (c.type === 501) {
    const { b, catalog } = getObject(a, c.id)
    if (!catalog) throw new Error('Unknown building')
    validatePlacement(a, catalog.levels[Math.max(0, b.lvl)], c.x, c.y, b)
    b.x = c.x
    b.y = c.y
    return
  }
  if (c.type !== 502) throw new Error(`Unsupported home command ${c.type}`)
  const { index, b, catalog } = getObject(a, c.id)
  if (!catalog || b.locked) throw new Error('Building locked or unknown')
  if (a.upgrades[index]) throw new Error('Building already upgrading')
  const target = Number(b.lvl) + 1,
    row = catalog.levels[target]
  if (!row) throw new Error('Building is at maximum level')
  const th = a.village.buildings.find((x) => building(x.data)?.name === 'Town Hall')
  if (Number(row.TownHallLevel) > Number(th?.lvl ?? 0) + 1)
    throw new Error('Town Hall level too low')
  const workers = Math.max(
    1,
    a.village.buildings.filter((x) => building(x.data)?.name === 'Worker Building').length
  )
  if (
    row.seconds > 0 &&
    Object.keys(a.upgrades).length + (a.obstacleClears || []).length >= workers
  )
    throw new Error('All builders are busy')
  charge(a, row.BuildResource, Number(row.BuildCost))
  if (row.seconds === 0) b.lvl = target
  else
    a.upgrades[index] = {
      targetLevel: target,
      startedAt: now,
      endsAt: now + row.seconds * 1000,
      resource: row.BuildResource,
      cost: Number(row.BuildCost)
    }
}
function upgradeWalls(account) {
  const result = { upgraded: 0, skipped: 0, reasons: {} }
  const skip = (reason) => {
    result.skipped++
    result.reasons[reason] = (result.reasons[reason] || 0) + 1
  }
  const expectedRejections = new Set([
    'Building locked or unknown', 'Building already upgrading', 'Building is at maximum level',
    'Town Hall level too low', 'All builders are busy', 'Insufficient resources'
  ])
  for (const [index, wall] of account.village.buildings.entries()) {
    if (building(wall.data)?.name !== 'Wall') continue
    if (wall.lvl < 0) {
      skip('Wall still under construction')
      continue
    }
    try {
      apply(account, { type: 502, id: 500000000 + index })
      result.upgraded++
    } catch (error) {
      if (!expectedRejections.has(error.message)) throw error
      skip(error.message)
    }
  }
  return result
}
module.exports = { Store, settle, home, apply, getObject, awardExperience, upgradeWalls }
