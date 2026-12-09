const { table, globals, building } = require('./catalog')
const { character } = require('./CharacterCatalog')

class Alliances {
  constructor(store) {
    this.store = store
  }

  async init() {
    await this.store.pool.query(
      `CREATE TABLE IF NOT EXISTS alliances (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(64) NOT NULL, description TEXT NOT NULL, badge_data_id INT NOT NULL, type INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`
    )
    await this.store.pool.query(
      `CREATE TABLE IF NOT EXISTS alliance_members (account_id INT UNSIGNED PRIMARY KEY, alliance_id INT UNSIGNED NOT NULL, role INT NOT NULL, joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE, FOREIGN KEY(alliance_id) REFERENCES alliances(id) ON DELETE CASCADE)`
    )
    await this.store.pool.query(
      `CREATE TABLE IF NOT EXISTS alliance_stream (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, alliance_id INT UNSIGNED NOT NULL, account_id INT UNSIGNED NOT NULL, state JSON NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(alliance_id) REFERENCES alliances(id) ON DELETE CASCADE, FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE)`
    )
  }

  async membership(accountId, connection = this.store.pool, lock = false) {
    const [rows] = await connection.execute(
      'SELECT a.id,a.name,a.badge_data_id,m.role FROM alliance_members m JOIN alliances a ON a.id=m.alliance_id WHERE m.account_id=?' +
        (lock ? ' FOR UPDATE' : ''),
      [accountId]
    )
    const row = rows[0]
    return row
      ? { highId: 0, lowId: row.id, name: row.name, badgeDataId: row.badge_data_id, role: row.role }
      : null
  }

  async get(id, connection = this.store.pool) {
    const [rows] = await connection.execute('SELECT * FROM alliances WHERE id=?', [id])
    if (!rows[0]) throw new Error('Alliance missing')
    const row = rows[0]
    const [members] = await connection.execute(
      'SELECT a.id,a.state,m.role FROM alliance_members m JOIN accounts a ON a.id=m.account_id WHERE m.alliance_id=? ORDER BY a.id',
      [id]
    )
    const entries = members.map((member) => {
      const account = this.store.parse(member)
      return {
        accountHighId: 0,
        accountLowId: account.id,
        name: account.name,
        nativeString: null,
        role: member.role,
        level: account.level,
        score: account.score,
        home: { highId: 0, lowId: account.id }
      }
    })
    return {
      highId: 0,
      lowId: row.id,
      name: row.name,
      description: row.description,
      badgeDataId: row.badge_data_id,
      type: row.type,
      memberCount: entries.length,
      score: entries.reduce((sum, member) => sum + member.score, 0),
      members: entries
    }
  }

  async list() {
    const [rows] = await this.store.pool.query('SELECT id FROM alliances ORDER BY id LIMIT 100')
    return Promise.all(rows.map((row) => this.get(row.id)))
  }

  async rankings() {
    const [rows] = await this.store.pool.query(
      `SELECT c.id,c.name,c.badge_data_id,COALESCE(SUM(CAST(JSON_UNQUOTE(JSON_EXTRACT(a.state,'$.score')) AS SIGNED)),0) AS score FROM alliances c LEFT JOIN alliance_members m ON m.alliance_id=c.id LEFT JOIN accounts a ON a.id=m.account_id GROUP BY c.id,c.name,c.badge_data_id ORDER BY score DESC,c.id LIMIT 200`
    )
    return rows.map((row, index) => ({
      highId: 0,
      lowId: row.id,
      name: row.name,
      order: index + 1,
      score: Number(row.score),
      badgeDataId: row.badge_data_id
    }))
  }

  async create(accountId, request) {
    if (typeof request.name !== 'string' || !request.name.trim() || request.name.length > 32)
      throw new Error('Invalid alliance name')
    if (typeof request.description !== 'string' || request.description.length > 1000)
      throw new Error('Invalid alliance description')
    if (![1, 2, 3].includes(request.type)) throw new Error('Invalid alliance type')
    if (!table('alliance_badges')[request.badgeDataId - 13000000])
      throw new Error('Invalid alliance badge')
    return this.store.transaction(accountId, async (account, connection) => {
      if (await this.membership(accountId, connection)) throw new Error('Already in alliance')
      const cost = Number(globals.ALLIANCE_CREATE_COST)
      if (account.gold < cost) throw new Error('Insufficient gold')
      const [result] = await connection.execute(
        'INSERT INTO alliances(name,description,badge_data_id,type) VALUES(?,?,?,?)',
        [request.name.trim(), request.description, request.badgeDataId, request.type]
      )
      await connection.execute(
        'INSERT INTO alliance_members(account_id,alliance_id,role) VALUES(?,?,2)',
        [accountId, result.insertId]
      )
      account.gold -= cost
      account.serverCommandId = (account.serverCommandId || 0) + 1
      return { allianceId: result.insertId }
    })
  }

  async join(accountId, allianceId) {
    return this.store.transaction(accountId, async (account, connection) => {
      if (await this.membership(accountId, connection)) throw new Error('Already in alliance')
      const [rows] = await connection.execute(
        'SELECT id,type FROM alliances WHERE id=? FOR UPDATE',
        [allianceId]
      )
      if (!rows[0] || rows[0].type !== 1) throw new Error('Alliance not open')
      const [counts] = await connection.execute(
        'SELECT COUNT(*) AS count FROM alliance_members WHERE alliance_id=?',
        [allianceId]
      )
      if (counts[0].count >= 50) throw new Error('Alliance full')
      await connection.execute(
        'INSERT INTO alliance_members(account_id,alliance_id,role) VALUES(?,?,1)',
        [accountId, allianceId]
      )
      account.serverCommandId = (account.serverCommandId || 0) + 1
      return { allianceId }
    })
  }

  async chat(accountId, message) {
    if (typeof message !== 'string' || !message.trim() || Buffer.byteLength(message, 'utf8') > 2000)
      throw new Error('Invalid chat message')
    return this.store.transaction(accountId, async (account, connection) => {
      const member = await this.membership(accountId, connection, true)
      if (!member) throw new Error('Alliance required')
      const entry = {
        accountHighId: 0,
        accountLowId: accountId,
        name: account.name,
        level: account.level,
        role: member.role,
        message,
        removed: false,
        ageSeconds: 0
      }
      const [result] = await connection.execute(
        'INSERT INTO alliance_stream(alliance_id,account_id,state) VALUES(?,?,?)',
        [member.lowId, accountId, JSON.stringify(entry)]
      )
      return { allianceId: member.lowId, entry: { ...entry, id: result.insertId } }
    })
  }

  async history(allianceId) {
    const [rows] = await this.store.pool.execute(
      'SELECT id,state,TIMESTAMPDIFF(SECOND,created_at,CURRENT_TIMESTAMP) AS age FROM alliance_stream WHERE alliance_id=? ORDER BY id DESC LIMIT 100',
      [allianceId]
    )
    return rows.reverse().map((row) => ({
      ...(typeof row.state === 'string' ? JSON.parse(row.state) : row.state),
      id: row.id,
      ageSeconds: Math.max(0, row.age)
    }))
  }

  async donate(accountId, entryId, dataId) {
    const [requests] = await this.store.pool.execute(
      'SELECT account_id FROM alliance_stream WHERE id=?',
      [entryId]
    )
    if (!requests.length || requests[0].account_id === accountId)
      throw new Error('Invalid donation request')
    const targetId = requests[0].account_id
    const connection = await this.store.pool.getConnection()
    try {
      await connection.beginTransaction()
      const [rows] = await connection.execute(
        'SELECT id,token,state FROM accounts WHERE id IN (?,?) ORDER BY id FOR UPDATE',
        [accountId, targetId]
      )
      if (rows.length !== 2) throw new Error('Account missing')
      const accounts = rows.map((row) => this.store.parse(row))
      const donor = accounts.find((account) => account.id === accountId)
      const receiver = accounts.find((account) => account.id === targetId)
      const { settle, awardExperience } = require('./store')
      for (const account of accounts) settle(account)
      const membership = await this.membership(accountId, connection, true)
      const recipientMembership = await this.membership(targetId, connection, true)
      if (!membership || recipientMembership?.lowId !== membership.lowId)
        throw new Error('Same alliance required')
      const [entries] = await connection.execute(
        'SELECT state FROM alliance_stream WHERE id=? AND alliance_id=? AND account_id=? FOR UPDATE',
        [entryId, membership.lowId, targetId]
      )
      if (!entries.length) throw new Error('Donation request missing')
      const entry =
        typeof entries[0].state === 'string' ? JSON.parse(entries[0].state) : entries[0].state
      if (entry.type !== 1 || entry.removed) throw new Error('Donation request closed')
      const troop = donor.army?.find((unit) => unit.dataId === dataId && unit.count > 0)
      const data = character(dataId)
      if (!troop || !data) throw new Error('Troop unavailable')
      const space = Number(data.HousingSpace)
      const castle = receiver.village.buildings.find(
        (object) =>
          building(object.data)?.name === 'Alliance Castle' && !object.locked && object.lvl >= 0
      )
      if (!castle) throw new Error('Clan castle unavailable')
      const liveCapacity = Number(building(castle.data).levels[castle.lvl].HousingSpace)
      const liveUsed = (receiver.allianceArmy || []).reduce(
        (sum, unit) => sum + unit.count * Number(character(unit.dataId)?.HousingSpace || 0),
        0
      )
      if (liveUsed + space > liveCapacity) throw new Error('Clan castle full')
      const used =
        entry.usedCapacity +
        entry.donors.reduce(
          (sum, container) =>
            sum +
            container.units.reduce(
              (total, id) => total + Number(character(id)?.HousingSpace || 0),
              0
            ),
          0
        )
      if (used + space > entry.totalCapacity) throw new Error('Clan castle full')
      let container = entry.donors.find((item) => item.highId === 0 && item.lowId === accountId)
      if (container && container.units.length >= globals.MAX_TROOP_DONATION_COUNT)
        throw new Error('Donation limit reached')
      if (!container) {
        container = { highId: 0, lowId: accountId, units: [] }
        entry.donors.push(container)
      }
      troop.count -= 1
      receiver.allianceArmy ||= []
      let received = receiver.allianceArmy.find((unit) => unit.dataId === dataId)
      if (!received) {
        received = { dataId, count: 0 }
        receiver.allianceArmy.push(received)
      }
      received.count += 1
      container.units.push(dataId)
      awardExperience(donor, space)
      donor.serverCommandId = (donor.serverCommandId || 0) + 1
      receiver.serverCommandId = (receiver.serverCommandId || 0) + 1
      await connection.execute('UPDATE alliance_stream SET state=? WHERE id=?', [
        JSON.stringify(entry),
        entryId
      ])
      for (const account of accounts) {
        const { id, token, ...state } = account
        state.lastSaved = Date.now()
        await connection.execute('UPDATE accounts SET state=? WHERE id=?', [
          JSON.stringify(state),
          id
        ])
      }
      await connection.commit()
      return {
        allianceId: membership.lowId,
        targetId,
        donor,
        receiver,
        entry: { ...entry, id: entryId },
        donorCommand: {
          type: 4,
          streamEntryId: entryId,
          characterDataId: dataId,
          commandId: donor.serverCommandId,
          subTick: -1
        },
        receiverCommand: {
          type: 5,
          donorName: donor.name,
          characterDataId: dataId,
          commandId: receiver.serverCommandId,
          subTick: -1
        }
      }
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  }

  async requestTroops(accountId, now = Date.now()) {
    return this.store.transaction(accountId, (account, connection) =>
      this.requestTroopsInTurn(account, connection, now)
    )
  }

  async requestTroopsInTurn(account, connection, now = Date.now(), allowCooldownNoop = false) {
    const cooldown = Number(globals.ALLIANCE_TROOP_REQUEST_COOLDOWN) * 1000
    if (account.lastTroopRequest != null && now - account.lastTroopRequest < cooldown) {
      if (allowCooldownNoop) return null
      throw new Error('Troop request cooldown active')
    }
    const accountId = account.id
    const member = await this.membership(accountId, connection, true)
    if (!member) throw new Error('Alliance required')
    const castle = account.village.buildings.find(
      (object) =>
        building(object.data)?.name === 'Alliance Castle' && !object.locked && object.lvl >= 0
    )
    if (!castle) throw new Error('Rebuild the clan castle first')
    const capacity = Number(building(castle.data).levels[castle.lvl].HousingSpace)
    const used = (account.allianceArmy || []).reduce(
      (sum, troop) => sum + troop.count * Number(character(troop.dataId)?.HousingSpace || 0),
      0
    )
    if (used >= capacity) throw new Error('Clan castle full')
    const entry = {
      type: 1,
      accountHighId: 0,
      accountLowId: accountId,
      name: account.name,
      level: account.level,
      role: member.role,
      ageSeconds: 0,
      removed: false,
      castleLevel: castle.lvl,
      totalCapacity: capacity,
      usedCapacity: used,
      donors: []
    }
    const [result] = await connection.execute(
      'INSERT INTO alliance_stream(alliance_id,account_id,state) VALUES(?,?,?)',
      [member.lowId, accountId, JSON.stringify(entry)]
    )
    account.lastTroopRequest = now
    return { allianceId: member.lowId, entry: { ...entry, id: result.insertId } }
  }

  async requestJoin(accountId, allianceId, message) {
    if (typeof message !== 'string' || Buffer.byteLength(message, 'utf8') > 2000)
      throw new Error('Invalid join request')
    return this.store.transaction(accountId, async (account, connection) => {
      if (await this.membership(accountId, connection)) throw new Error('Already in alliance')
      const [clans] = await connection.execute('SELECT type FROM alliances WHERE id=? FOR UPDATE', [
        allianceId
      ])
      if (!clans.length || clans[0].type === 3) throw new Error('Alliance unavailable')
      const [existing] = await connection.execute(
        `SELECT id FROM alliance_stream WHERE alliance_id=? AND account_id=? AND JSON_EXTRACT(state,'$.type')=3 AND JSON_EXTRACT(state,'$.state')=1`,
        [allianceId, accountId]
      )
      if (existing.length) throw new Error('Join request already pending')
      const entry = {
        type: 3,
        accountHighId: 0,
        accountLowId: accountId,
        name: account.name,
        level: account.level,
        role: 1,
        ageSeconds: 0,
        removed: false,
        home: { highId: 0, lowId: accountId },
        message,
        responderName: null,
        state: 1
      }
      const [result] = await connection.execute(
        'INSERT INTO alliance_stream(alliance_id,account_id,state) VALUES(?,?,?)',
        [allianceId, accountId, JSON.stringify(entry)]
      )
      return { allianceId, entry: { ...entry, id: result.insertId } }
    })
  }

  async respondJoin(accountId, entryId, accepted) {
    if (![0, 1].includes(accepted)) throw new Error('Invalid join response')
    return this.store.transaction(accountId, async (account, connection) => {
      const member = await this.membership(accountId, connection, true)
      if (!member || ![2, 3].includes(member.role)) throw new Error('Leader or elder required')
      const [rows] = await connection.execute(
        'SELECT account_id,state FROM alliance_stream WHERE id=? AND alliance_id=? FOR UPDATE',
        [entryId, member.lowId]
      )
      if (!rows.length) throw new Error('Join request missing')
      const entry = typeof rows[0].state === 'string' ? JSON.parse(rows[0].state) : rows[0].state
      if (entry.type !== 3 || entry.state !== 1) throw new Error('Join request already resolved')
      const targetId = rows[0].account_id
      if (accepted) {
        if (await this.membership(targetId, connection))
          throw new Error('Applicant already in alliance')
        const [counts] = await connection.execute(
          'SELECT COUNT(*) AS count FROM alliance_members WHERE alliance_id=?',
          [member.lowId]
        )
        if (counts[0].count >= 50) throw new Error('Alliance full')
        await connection.execute(
          'INSERT INTO alliance_members(account_id,alliance_id,role) VALUES(?,?,1)',
          [targetId, member.lowId]
        )
      }
      entry.state = accepted ? 2 : 3
      entry.responderName = account.name
      await connection.execute('UPDATE alliance_stream SET state=? WHERE id=?', [
        JSON.stringify(entry),
        entryId
      ])
      return {
        allianceId: member.lowId,
        targetId,
        accepted: Boolean(accepted),
        commandId: accepted ? await this.nextAccountCommandId(connection, targetId) : null,
        entry: { ...entry, id: entryId }
      }
    })
  }

  async invite(accountId, targetId) {
    if (accountId === targetId) throw new Error('Cannot invite yourself')
    return this.store.transaction(accountId, async (account, connection) => {
      const membership = await this.membership(accountId, connection, true)
      if (!membership || ![2, 3].includes(membership.role))
        throw new Error('Leader or elder required')
      const [targets] = await connection.execute('SELECT id FROM accounts WHERE id=?', [targetId])
      if (!targets.length) throw new Error('Account missing')
      const alliance = {
        highId: 0,
        lowId: membership.lowId,
        name: membership.name,
        badgeDataId: membership.badgeDataId
      }
      const entry = {
        type: 4,
        accountHighId: 0,
        accountLowId: accountId,
        name: account.name,
        level: account.level,
        ageSeconds: 0,
        removed: false,
        isNew: true,
        alliance
      }
      const [result] = await connection.execute(
        'INSERT INTO avatar_stream(account_id,type,state) VALUES(?,4,?)',
        [targetId, JSON.stringify(entry)]
      )
      return { targetId, entry: { ...entry, id: result.insertId } }
    })
  }

  async joinInvitation(accountId, entryId) {
    return this.store.transaction(accountId, async (account, connection) => {
      if (await this.membership(accountId, connection)) throw new Error('Already in alliance')
      const [entries] = await connection.execute(
        'SELECT type,state,removed FROM avatar_stream WHERE id=? AND account_id=? FOR UPDATE',
        [entryId, accountId]
      )
      const invitation = entries[0]
      if (!invitation || invitation.type !== 4 || invitation.removed)
        throw new Error('Invitation missing')
      const entry =
        typeof invitation.state === 'string' ? JSON.parse(invitation.state) : invitation.state
      const allianceId = entry.alliance.lowId
      const [clans] = await connection.execute('SELECT id FROM alliances WHERE id=? FOR UPDATE', [
        allianceId
      ])
      if (!clans.length) throw new Error('Alliance missing')
      const [counts] = await connection.execute(
        'SELECT COUNT(*) AS count FROM alliance_members WHERE alliance_id=?',
        [allianceId]
      )
      if (counts[0].count >= 50) throw new Error('Alliance full')
      await connection.execute(
        'INSERT INTO alliance_members(account_id,alliance_id,role) VALUES(?,?,1)',
        [accountId, allianceId]
      )
      await connection.execute('UPDATE avatar_stream SET removed=TRUE WHERE id=?', [entryId])
      account.serverCommandId = (account.serverCommandId || 0) + 1
      return { allianceId }
    })
  }

  async settings(accountId, request) {
    if (typeof request.description !== 'string' || request.description.length > 1000)
      throw new Error('Invalid alliance description')
    if (
      ![1, 2, 3].includes(request.type) ||
      !table('alliance_badges')[request.badgeDataId - 13000000]
    )
      throw new Error('Invalid alliance settings')
    return this.store.transaction(accountId, async (account, connection) => {
      const member = await this.membership(accountId, connection, true)
      if (!member || member.role !== 2) throw new Error('Leader required')
      await connection.execute(
        'UPDATE alliances SET description=?,badge_data_id=?,type=? WHERE id=?',
        [request.description, request.badgeDataId, request.type, member.lowId]
      )
      const [members] = await connection.execute(
        'SELECT account_id FROM alliance_members WHERE alliance_id=? ORDER BY account_id',
        [member.lowId]
      )
      const updates = []
      for (const { account_id: recipientId } of members) {
        let commandId
        if (recipientId === accountId) {
          account.serverCommandId = (account.serverCommandId || 0) + 1
          commandId = account.serverCommandId
        } else {
          commandId = await this.nextAccountCommandId(connection, recipientId)
        }
        updates.push({
          accountId: recipientId,
          command: {
            type: 6,
            allianceHighId: 0,
            allianceLowId: member.lowId,
            badgeDataId: request.badgeDataId,
            commandId,
            subTick: -1
          }
        })
      }
      return { allianceId: member.lowId, updates }
    })
  }

  async nextAccountCommandId(connection, targetId) {
    await connection.execute(
      "UPDATE accounts SET state=JSON_SET(state,'$.serverCommandId',COALESCE(JSON_EXTRACT(state,'$.serverCommandId'),0)+1) WHERE id=?",
      [targetId]
    )
    const [rows] = await connection.execute(
      "SELECT JSON_EXTRACT(state,'$.serverCommandId') AS commandId FROM accounts WHERE id=?",
      [targetId]
    )
    return Number(rows[0].commandId)
  }

  async changeRole(accountId, targetId, role) {
    if (![1, 2, 3].includes(role) || accountId === targetId) throw new Error('Invalid role change')
    return this.store.transaction(accountId, async (account, connection) => {
      let actor = await this.membership(accountId, connection)
      if (!actor || actor.role !== 2) throw new Error('Leader required')
      await connection.execute('SELECT id FROM alliances WHERE id=? FOR UPDATE', [actor.lowId])
      actor = await this.membership(accountId, connection, true)
      const target = await this.membership(targetId, connection, true)
      if (!actor || !target || target.lowId !== actor.lowId) throw new Error('Member missing')
      if (actor.role !== 2) throw new Error('Leader required')
      await connection.execute('UPDATE alliance_members SET role=? WHERE account_id=?', [
        role,
        targetId
      ])
      if (role === 2)
        await connection.execute('UPDATE alliance_members SET role=1 WHERE account_id=?', [
          accountId
        ])
      const targetCommand = {
        type: 8,
        allianceHighId: 0,
        allianceLowId: actor.lowId,
        role,
        commandId: await this.nextAccountCommandId(connection, targetId),
        subTick: -1
      }
      let actorCommand = null
      if (role === 2) {
        account.serverCommandId = (account.serverCommandId || 0) + 1
        actorCommand = { ...targetCommand, role: 1, commandId: account.serverCommandId }
      }
      return { targetId, role, allianceId: actor.lowId, targetCommand, actorCommand }
    })
  }

  async kick(accountId, targetId) {
    if (accountId === targetId) throw new Error('Cannot kick yourself')
    return this.store.transaction(accountId, async (account, connection) => {
      let actor = await this.membership(accountId, connection)
      if (!actor) throw new Error('Alliance required')
      await connection.execute('SELECT id FROM alliances WHERE id=? FOR UPDATE', [actor.lowId])
      actor = await this.membership(accountId, connection, true)
      const target = await this.membership(targetId, connection, true)
      if (!actor || !target || target.lowId !== actor.lowId) throw new Error('Member missing')
      if (!(actor.role === 2 && target.role !== 2) && !(actor.role === 3 && target.role === 1))
        throw new Error('Insufficient alliance role')
      await connection.execute('DELETE FROM alliance_members WHERE account_id=?', [targetId])
      const targetCommand = {
        type: 2,
        allianceHighId: 0,
        allianceLowId: actor.lowId,
        commandId: await this.nextAccountCommandId(connection, targetId),
        subTick: -1
      }
      return { targetId, allianceId: actor.lowId, targetCommand }
    })
  }

  async leave(accountId) {
    return this.store.transaction(accountId, async (account, connection) => {
      const membership = await this.membership(accountId, connection)
      if (!membership) return null
      await connection.execute('SELECT id FROM alliances WHERE id=? FOR UPDATE', [membership.lowId])
      await connection.execute('DELETE FROM alliance_members WHERE account_id=?', [accountId])
      const [remaining] = await connection.execute(
        'SELECT account_id FROM alliance_members WHERE alliance_id=? ORDER BY joined_at,account_id',
        [membership.lowId]
      )
      let successor = null
      if (!remaining.length) {
        await connection.execute('DELETE FROM alliances WHERE id=?', [membership.lowId])
      } else if (membership.role === 2) {
        const accountId = remaining[0].account_id
        await connection.execute('UPDATE alliance_members SET role=2 WHERE account_id=?', [accountId])
        successor = {
          accountId,
          command: {
            type: 8,
            allianceHighId: 0,
            allianceLowId: membership.lowId,
            role: 2,
            commandId: await this.nextAccountCommandId(connection, accountId),
            subTick: -1
          }
        }
      }
      account.serverCommandId = (account.serverCommandId || 0) + 1
      return { ...membership, hasRemainingMembers: remaining.length > 0, successor }
    })
  }
}

module.exports = Alliances
