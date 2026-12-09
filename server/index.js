'use strict'
const net = require('node:net'),
  { randomBytes } = require('node:crypto')
const ByteStream = require('../ByteStream')
const MessageFactory = require('../Protocol/MessageFactory')
const factory = new MessageFactory()
const LoginFailedMessage = require('../Protocol/Messages/Server/LoginFailedMessage')
const LoginOkMessage = require('../Protocol/Messages/Server/LoginOkMessage')
const OwnHomeDataMessage = require('../Protocol/Messages/Server/OwnHomeDataMessage')
const NpcDataMessage = require('../Protocol/Messages/Server/NpcDataMessage')
const { findNpc, canAttackNpc } = require('./NpcCatalog')
const KeepAliveOkMessage = require('../Protocol/Messages/Server/KeepAliveOkMessage')
const GlobalChatLineMessage = require('../Protocol/Messages/Server/GlobalChatLineMessage')
const VisitedHomeDataMessage = require('../Protocol/Messages/Server/VisitedHomeDataMessage')
const ServerErrorMessage = require('../Protocol/Messages/Server/ServerErrorMessage')
const AllianceMemberMessage = require('../Protocol/Messages/Server/AllianceMemberMessage')
const AllianceMemberRemovedMessage = require('../Protocol/Messages/Server/AllianceMemberRemovedMessage')
const AllianceDataMessage = require('../Protocol/Messages/Server/AllianceDataMessage')
const JoinableAllianceListMessage = require('../Protocol/Messages/Server/JoinableAllianceListMessage')
const AllianceJoinFailedMessage = require('../Protocol/Messages/Server/AllianceJoinFailedMessage')
const AllianceJoinOkMessage = require('../Protocol/Messages/Server/AllianceJoinOkMessage')
const AllianceLeaveOkMessage = require('../Protocol/Messages/Server/AllianceLeaveOkMessage')
const ChangeAllianceMemberRoleOkMessage = require('../Protocol/Messages/Server/ChangeAllianceMemberRoleOkMessage')
const KickAllianceMemberOkMessage = require('../Protocol/Messages/Server/KickAllianceMemberOkMessage')
const AllianceStreamMessage = require('../Protocol/Messages/Server/AllianceStreamMessage')
const AllianceStreamEntryMessage = require('../Protocol/Messages/Server/AllianceStreamEntryMessage')
const AllianceRankingListMessage = require('../Protocol/Messages/Server/AllianceRankingListMessage')
const AvatarRankingListMessage = require('../Protocol/Messages/Server/AvatarRankingListMessage')
const AvatarStreamMessage = require('../Protocol/Messages/Server/AvatarStreamMessage')
const AvatarStreamEntryMessage = require('../Protocol/Messages/Server/AvatarStreamEntryMessage')
const AvatarStreamEntryRemovedMessage = require('../Protocol/Messages/Server/AvatarStreamEntryRemovedMessage')
const AllianceInvitationSendFailedMessage = require('../Protocol/Messages/Server/AllianceInvitationSendFailedMessage')
const AllianceInvitationSentOkMessage = require('../Protocol/Messages/Server/AllianceInvitationSentOkMessage')
const AllianceJoinRequestFailedMessage = require('../Protocol/Messages/Server/AllianceJoinRequestFailedMessage')
const AllianceJoinRequestOkMessage = require('../Protocol/Messages/Server/AllianceJoinRequestOkMessage')
const AvatarNameChangeFailedMessage = require('../Protocol/Messages/Server/AvatarNameChangeFailedMessage')
const AvailableServerCommandMessage = require('../Protocol/Messages/Server/AvailableServerCommandMessage')
const config = require('../config.json'),
  { Store, upgradeWalls } = require('./store'),
  { RC4, frame } = require('./wire'),
  messages = require('./messages')
function createServer(store, settings = config) {
  const sessions = new Map(),
    sockets = new Set()
  const server = net.createServer((socket) => {
    const peer = `${socket.remoteAddress}:${socket.remotePort}`
    console.log(`[Connect] peer=${peer} at=${new Date().toISOString()}`)
    sockets.add(socket)
    socket.setNoDelay(true)
    socket.setTimeout(120000, () => socket.destroy())
    const session = {
      id: randomBytes(16).toString('hex'),
      input: new RC4(),
      output: new RC4(),
      account: null,
      npcBattle: null,
      lastTurn: -1,
      issuedCommands: new Map()
    }
    let buffer = Buffer.alloc(0),
      queue = Promise.resolve(),
      queued = 0,
      queuedBytes = 0
    const send = (id, body, version = 0) => {
      if (socket.destroyed) return
      if (socket.writableLength > 2 * 1024 * 1024) throw new Error('Slow client')
      if ([24111, 24303, 24305].includes(id)) {
        const CommandFactory = require('../Protocol/CommandFactory')
        const reader = new ByteStream(body)
        if (id !== 24111) {
          const prefix = new ByteStream()
          prefix.writeInt(id === 24303 ? 1 : 2)
          reader.buffer = Buffer.concat([prefix.buffer.subarray(0, prefix.offset), body])
        }
        const command = new CommandFactory('Server').decode(reader)
        session.issuedCommands.set(command.commandId, command)
      }
      socket.write(frame(id, version, session.output.apply(body)))
      console.log(
        `[Send] peer=${peer} account=${session.account?.id ?? 'none'} id=${id} version=${version} bytes=${body.length}`
      )
    }
    socket.sendPacket = send
    const sendHome = (account) => {
      // A new village snapshot restarts the client's turn counter.
      session.lastTurn = -1
      session.id = randomBytes(16).toString('hex')
      session.buildings = account.village.buildings.map((object) => object.uid)
      session.traps = (account.village.traps || []).map((object) => object.uid)
      session.decos = (account.village.decos || []).map((object) => object.uid)
      session.obstacles = structuredClone(account.village.obstacles)
      new OwnHomeDataMessage(socket, account).send()
    }
    socket.refreshTrail = () => {
      queue = queue.then(async () => {
        if (socket.destroyed || session.visiting || session.npcBattle) return
        session.account = await store.refresh(session.account.id)
        sendHome(session.account)
      }).catch(error => console.warn(`[NpcRefreshFailed] ${error.message}`))
    }
    const broadcastAllianceEntry = (clan, entry) => {
      for (const member of clan.members) {
        const recipient = sessions.get(member.accountLowId)
        if (!recipient || recipient.destroyed) continue
        try {
          new AllianceStreamEntryMessage(recipient, entry).send()
        } catch (error) {
          console.warn(`[AllianceStreamDelivery] account=${member.accountLowId} reason=${error.message}`)
        }
      }
    }
    const notifyRosterJoin = (clan, accountId) => {
      const joined = clan.members.find((member) => member.accountLowId === accountId)
      if (!joined) return
      for (const member of clan.members) {
        if (member.accountLowId === accountId) continue
        const recipient = sessions.get(member.accountLowId)
        if (!recipient || recipient.destroyed) continue
        try {
          new AllianceMemberMessage(recipient, joined).send()
        } catch (error) {
          console.warn(`[AllianceRosterDelivery] account=${member.accountLowId} reason=${error.message}`)
        }
      }
    }
    const notifyRosterRemoval = (clan, accountLowId) => {
      for (const member of clan.members) {
        const recipient = sessions.get(member.accountLowId)
        if (!recipient || recipient.destroyed) continue
        try {
          new AllianceMemberRemovedMessage(recipient, {
            accountLowId: accountLowId
          }).send()
        } catch (error) {
          console.warn(`[AllianceRosterDelivery] account=${member.accountLowId} reason=${error.message}`)
        }
      }
    }
    const resolveObstacle = (command) => {
      if (command.command) resolveObstacle(command.command)
      for (const [key, base] of [
        ['traps', 504000000],
        ['decos', 506000000]
      ]) {
        if (Number.isInteger(command.id) && command.id >= base && command.id < base + 1000000) {
          const uid = session[key]?.[command.id - base]
          if (uid) command.placeableUid = uid
        }
      }
      if (Number.isInteger(command.id) && command.id >= 500000000 && command.id < 501000000) {
        const uid = session.buildings?.[command.id - 500000000]
        if (uid) command.buildingUid = uid
      }
      if (
        [507, 514].includes(command.type) ||
        (command.type === 505 && command.id >= 503000000 && command.id < 504000000)
      ) {
        const obstacle = session.obstacles?.[command.id - 503000000]
        if (!obstacle) throw new Error('Invalid obstacle object ID')
        command.obstacle = { data: obstacle.data, x: obstacle.x, y: obstacle.y }
      }
    }
    async function receive(id, body) {
      if (socket.destroyed || socket.writableEnded) return
      console.log(
        `[Receive] peer=${peer} account=${session.account?.id ?? 'none'} id=${id} bytes=${body.length}`
      )
      const payload = session.input.apply(body)
      if (id === 10101) {
        if (session.account) throw new Error('Already logged in')
        const LoginMessage = factory.handle(id)
        const login = new LoginMessage(payload)
        let account
        try {
          login.decode()
          account = await store.login(login.accountHighId, login.accountLowId, login.passToken)
        } catch (error) {
          console.warn(`[LoginRejected] peer=${peer} reason=${error.message}`)
          if (!socket.destroyed) {
            new LoginFailedMessage(socket).send()
            socket.end()
          }
          return
        }
        if (socket.destroyed) return
        sessions.get(account.id)?.destroy()
        sessions.set(account.id, socket)
        session.account = account
        console.log(`[Login] account=${account.id} name=${account.name}`)
        new LoginOkMessage(socket, account).send()
        sendHome(account)
        if (account.alliance)
          new AllianceStreamMessage(
            socket,
            await store.alliances.history(account.alliance.lowId)
          ).send()
        return
      }
      if (!session.account) throw new Error('Login required')
      if (id === 10108) {
        new KeepAliveOkMessage(socket).send()
        return
      }
      if (id === 10212) {
        const ChangeAvatarNameMessage = factory.handle(id)
        const request = new ChangeAvatarNameMessage(payload)
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Unexpected avatar name data')
          const { account } = await store.changeAvatarName(session.account.id, request.name, request.nameSetByUser)
          session.account = account
          if (account.nameSetByUser === 0) {
            session.visiting = false
            session.npcBattle = null
            sendHome(account)
            return
          }
          new AvailableServerCommandMessage(socket, {
            type: 3,
            name: account.name,
            commandId: account.serverCommandId,
            subTick: -1
          }).send()
        } catch (error) {
          console.warn(`[AvatarNameRejected] account=${session.account.id} reason=${error.message}`)
          new AvatarNameChangeFailedMessage(socket).send()
        }
        return
      }
      if (id === 14123 || id === 14106) {
        new ServerErrorMessage(socket, { message: 'Multiplayer battles are not available yet.' }).send()
        new (require('../Protocol/Messages/Server/WaitingToGoHomeMessage'))(socket).send()
        sendHome(session.account)
        return
      }
      if (id === 14134) {
        try {
          const AttackNpcMessage = factory.handle(id)
          const request = new AttackNpcMessage(payload)
          request.decode()
          const npc = findNpc(request.npcDataId)
          session.account = await store.refresh(session.account.id)
          if (!canAttackNpc(session.account, npc.dataId)) {
            console.warn(`[NpcLocked] account=${session.account.id} npc=${npc.name} dataId=${npc.dataId}`)
            new ServerErrorMessage(socket, { message: 'Earn at least two stars on the previous stage.' }).send()
            session.npcBattle = null
            session.visiting = false
            sendHome(session.account)
            return
          }
          session.npcBattle = { dataId: npc.dataId }
          session.lastTurn = -1
          console.log(
            `[NpcBattle] account=${session.account.id} npc=${npc.name} dataId=${npc.dataId}`
          )
          new NpcDataMessage(socket, session.account, npc).send()
        } catch (error) {
          console.warn(`[NpcRejected] account=${session.account.id} reason=${error.message}`)
          session.npcBattle = null
          sendHome(session.account)
        }
        return
      }
      if (id === 14101) {
        session.visiting = false
        if ([17000000, 17000001].includes(session.npcBattle?.dataId)) {
          const lastMission = session.npcBattle.dataId === 17000001 ? 9 : 2
          await store.transaction(session.account.id, (account) => {
            account.completedMissions = [
              ...new Set([
                ...(account.completedMissions || []),
                ...Array.from({ length: lastMission + 1 }, (_, index) => 21000000 + index)
              ])
            ]
          })
        }
        //NPC packets remain available without an authoritative battle simulator.
        //Keep existing saved stars; do not invent results from client commands.
        session.npcBattle = null
        session.account = await store.refresh(session.account.id)
        sendHome(session.account)
        return
      }
      if (id === 14102) {
        if (session.visiting) return
        if (session.npcBattle) {
          if (payload.length < 12) throw new Error('Truncated NPC battle turn')
          const battleTurn = new ByteStream(payload)
          const turn = battleTurn.readInt() //subTick
          battleTurn.readInt() //checksum
          const count = battleTurn.readInt() //commandCount
          if (turn < 0 || count < 0 || count > 128) throw new Error('Invalid NPC battle turn')
          const data = messages.commands(payload)
          const battle = session.npcBattle
          if (turn > 20000 || turn <= session.lastTurn || battle.ended) return
          const placements = []
          let ended = false
          for (const command of data.commands) {
            if (command.subTick < 0 || command.subTick > turn) throw new Error('Invalid battle command time')
            if (command.type === 603) {
              ended = true
              break
            }
            if (command.type === 600) placements.push(command)
          }
          if (placements.length) {
            session.account = (await store.transaction(session.account.id, (account, connection) =>
              (async () => {
                for (const command of placements) {
                  if (command.type !== 600) continue
                  const troop = account.army?.find((unit) => unit.dataId === command.dataId && unit.count > 0)
                  if (!troop) throw new Error('Troop unavailable')
                  troop.count--
                }
                account.army = (account.army || []).filter((unit) => unit.count > 0)
              })()
            )).account
          }
          battle.ended = ended
          session.lastTurn = turn
          return
        }
        try {
          const data = messages.commands(payload)
          data.commands = data.commands.filter((command) => {
            if (command.type >= 500) return true
            const issued = session.issuedCommands.get(command.commandId)
            if (!issued) throw new Error('Unknown server command acknowledgement')
            for (const key of Object.keys(issued)) {
              if (key !== 'subTick' && issued[key] !== command[key])
                throw new Error('Server command acknowledgement mismatch')
            }
            return false
          })
          for (const command of data.commands) resolveObstacle(command)
          if (data.commands.length)
            console.log(
              `[HomeCommands] account=${session.account.id} commands=${JSON.stringify(data.commands)}`
            )
          if (data.turn < session.lastTurn) {
            if (data.commands.length === 0) return
            throw new Error('Stale home turn')
          }
          if (data.commands.length) {
            const result = await store.turn(
              session.account.id,
              session.id,
              data.turn,
              payload,
              data.commands
            )
            session.account = result.account
            for (const key of ['traps', 'decos']) {
              for (const object of result.account.village[key] || []) {
                if (!session[key].includes(object.uid)) session[key].push(object.uid)
              }
            }
            for (const object of result.account.village.buildings) {
              if (!session.buildings.includes(object.uid)) session.buildings.push(object.uid)
            }
            for (const request of result.result.troopRequests || []) {
              try {
                const clan = await store.alliances.get(request.allianceId)
                broadcastAllianceEntry(clan, request.entry)
              } catch (error) {
                console.warn(`[TroopRequestDelivery] account=${session.account.id} reason=${error.message}`)
              }
            }
            console.log(
              `[HomeTurn] account=${session.account.id} turn=${data.turn} commands=${data.commands.map((c) => c.type).join(',')} duplicate=${result.result.duplicate}`
            )
          }
          session.lastTurn = Math.max(session.lastTurn, data.turn)
        } catch (error) {
          console.warn(`[HomeRejected] account=${session.account.id} reason=${error.message}`)
          session.account = await store.refresh(session.account.id)
          sendHome(session.account)
        }
        return
      }
      if ([14301, 14302, 14303, 14305, 14306, 14307, 14308, 14316, 14323].includes(id)) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        let joined = false
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing alliance bytes')
          if (id === 14303) {
            new JoinableAllianceListMessage(socket, await store.alliances.list()).send()
          } else if (id === 14302) {
            if (request.allianceHighId !== 0) throw new Error('Invalid alliance ID')
            new AllianceDataMessage(socket, await store.alliances.get(request.allianceLowId)).send()
          } else if (id === 14316) {
            const result = await store.alliances.settings(session.account.id, request)
            session.account = result.account
            const clan = await store.alliances.get(result.result.allianceId)
            for (const update of result.result.updates) {
              const recipient = sessions.get(update.accountId)
              if (!recipient || recipient.destroyed) continue
              try {
                new AvailableServerCommandMessage(recipient, update.command).send()
                new AllianceDataMessage(recipient, clan).send()
              } catch (error) {
                console.warn(`[AllianceSettingsDelivery] account=${update.accountId} reason=${error.message}`)
              }
            }
          } else if (id === 14306 || id === 14307) {
            if (request.accountHighId !== 0 || request.accountLowId <= 0)
              throw new Error('Invalid member ID')
            const result =
              id === 14306
                ? await store.alliances.changeRole(
                    session.account.id,
                    request.accountLowId,
                    request.role
                  )
                : await store.alliances.kick(session.account.id, request.accountLowId)
            session.account = result.account
            {
              const { targetId, targetCommand, actorCommand } = result.result
              const recipient = sessions.get(targetId)
              if (actorCommand) new AvailableServerCommandMessage(socket, actorCommand).send()
              if (recipient && !recipient.destroyed) {
                try {
                  new AvailableServerCommandMessage(recipient, targetCommand).send()
                } catch (error) {
                  console.warn(`[AllianceCommandDelivery] account=${targetId} reason=${error.message}`)
                }
              }
            }
            const Response =
              id === 14306 ? ChangeAllianceMemberRoleOkMessage : KickAllianceMemberOkMessage
            new Response(socket, {
              accountHighId: 0,
              accountLowId: request.accountLowId,
              role: request.role
            }).send()
            const clan = await store.alliances.get(result.result.allianceId)
            new AllianceDataMessage(socket, clan).send()
            if (id === 14307) notifyRosterRemoval(clan, request.accountLowId)
          } else if (id === 14308) {
            const result = await store.alliances.leave(session.account.id)
            session.account = result.account
            if (result.result) {
              new AllianceLeaveOkMessage(socket, {
                type: 2,
                allianceHighId: 0,
                allianceLowId: result.result.lowId,
                commandId: result.account.serverCommandId,
                subTick: -1
              }).send()
              const successor = result.result.successor
              const successorSocket = successor && sessions.get(successor.accountId)
              if (successorSocket && !successorSocket.destroyed) {
                try {
                  new AvailableServerCommandMessage(successorSocket, successor.command).send()
                } catch (error) {
                  console.warn(`[AllianceSuccessionDelivery] account=${successor.accountId} reason=${error.message}`)
                }
              }
              if (result.result.hasRemainingMembers) {
                const clan = await store.alliances.get(result.result.lowId)
                notifyRosterRemoval(clan, session.account.id)
              }
            }
          } else {
            if (id === 14305 && request.allianceHighId !== 0) throw new Error('Invalid alliance ID')
            const result =
              id === 14301
                ? await store.alliances.create(session.account.id, request)
                : id === 14323
                  ? await store.alliances.joinInvitation(session.account.id, request.streamEntryId)
                  : await store.alliances.join(session.account.id, request.allianceLowId)
            session.account = result.account
            joined = true
            const alliance = result.account.alliance
            new AllianceJoinOkMessage(socket, {
              type: 1,
              allianceHighId: 0,
              allianceLowId: alliance.lowId,
              allianceName: alliance.name,
              badgeDataId: alliance.badgeDataId,
              isAllianceCreation: id === 14301 ? 1 : 0,
              commandId: result.account.serverCommandId,
              subTick: -1
            }).send()
            const clan = await store.alliances.get(alliance.lowId)
            new AllianceDataMessage(socket, clan).send()
            if (id !== 14301) notifyRosterJoin(clan, session.account.id)
            new AllianceStreamMessage(socket, await store.alliances.history(alliance.lowId)).send()
          }
        } catch (error) {
          console.warn(`[AllianceRejected] account=${session.account.id} reason=${error.message}`)
          if (!joined && (id === 14305 || id === 14323))
            new AllianceJoinFailedMessage(socket).send()
          else new ServerErrorMessage(socket, { message: error.message }).send()
        }
        return
      }
      if (id === 14310) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing donation bytes')
          const result = await store.alliances.donate(
            session.account.id,
            request.streamEntryId,
            request.characterDataId
          )
          session.account = result.donor
          new AvailableServerCommandMessage(socket, result.donorCommand).send()
          const receiver = sessions.get(result.targetId)
          if (receiver && !receiver.destroyed)
            new AvailableServerCommandMessage(receiver, result.receiverCommand).send()
          const clan = await store.alliances.get(result.allianceId)
          broadcastAllianceEntry(clan, result.entry)
        } catch (error) {
          console.warn(`[DonationRejected] account=${session.account.id} reason=${error.message}`)
        }
        return
      }
      if (id === 14321) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing join response bytes')
          const result = await store.alliances.respondJoin(
            session.account.id,
            request.streamEntryId,
            request.accepted
          )
          session.account = result.account
          const clan = await store.alliances.get(result.result.allianceId)
          broadcastAllianceEntry(clan, result.result.entry)
          if (result.result.accepted) notifyRosterJoin(clan, result.result.targetId)
          const recipient = sessions.get(result.result.targetId)
          if (result.result.accepted && recipient && !recipient.destroyed) {
            new AllianceJoinOkMessage(recipient, {
              type: 1,
              allianceHighId: 0,
              allianceLowId: clan.lowId,
              allianceName: clan.name,
              badgeDataId: clan.badgeDataId,
              isAllianceCreation: 0,
              commandId: result.result.commandId,
              subTick: -1
            }).send()
            new AllianceDataMessage(recipient, clan).send()
            new AllianceStreamMessage(recipient, await store.alliances.history(clan.lowId)).send()
          }
        } catch (error) {
          console.warn(
            `[JoinResponseRejected] account=${session.account.id} reason=${error.message}`
          )
          new ServerErrorMessage(socket, { message: error.message }).send()
        }
        return
      }
      if (id === 14322) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        let invitation
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing invitation bytes')
          if (request.accountHighId !== 0) throw new Error('Invalid account ID')
          invitation = (await store.alliances.invite(session.account.id, request.accountLowId)).result
        } catch (error) {
          console.warn(`[InvitationRejected] account=${session.account.id} reason=${error.message}`)
          new AllianceInvitationSendFailedMessage(socket).send()
          return
        }
        new AllianceInvitationSentOkMessage(socket).send()
        const recipient = sessions.get(invitation.targetId)
        if (recipient && !recipient.destroyed) {
          try {
            new AvatarStreamEntryMessage(recipient, invitation.entry).send()
          } catch (error) {
            console.warn(`[InvitationDelivery] account=${invitation.targetId} reason=${error.message}`)
          }
        }
        return
      }
      if ([14405, 14418].includes(id)) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing inbox bytes')
          if (id === 14405)
            new AvatarStreamMessage(socket, await store.avatarHistory(session.account.id)).send()
          else if (await store.removeAvatarEntry(session.account.id, request.streamEntryId))
            new AvatarStreamEntryRemovedMessage(socket, {
              streamEntryId: request.streamEntryId
            }).send()
        } catch (error) {
          console.warn(`[InboxRejected] account=${session.account.id} reason=${error.message}`)
          new ServerErrorMessage(socket, { message: error.message }).send()
        }
        return
      }
      if (id === 14401 || id === 14403) {
        if (payload.length) throw new Error('Trailing ranking request bytes')
        if (id === 14401)
          new AllianceRankingListMessage(socket, await store.alliances.rankings()).send()
        else new AvatarRankingListMessage(socket, await store.avatarRankings()).send()
        return
      }
      if ([14309, 14315, 14317].includes(id)) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        let result
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing alliance chat bytes')
          if (id === 14317 && request.allianceHighId !== 0) throw new Error('Invalid alliance ID')
          result =
            id === 14315
              ? await store.alliances.chat(session.account.id, request.message)
              : id === 14309
                ? await store.alliances.requestTroops(session.account.id)
                : await store.alliances.requestJoin(
                    session.account.id,
                    request.allianceLowId,
                    request.message
                  )
        } catch (error) {
          console.warn(
            `[AllianceStreamRequestRejected] account=${session.account.id} reason=${error.message}`
          )
          if (id === 14317) new AllianceJoinRequestFailedMessage(socket).send()
          return
        }
        session.account = result.account
        if (id === 14317) new AllianceJoinRequestOkMessage(socket).send()
        try {
          const clan = await store.alliances.get(result.result.allianceId)
          broadcastAllianceEntry(clan, result.result.entry)
        } catch (error) {
          console.warn(`[AllianceStreamLookup] account=${session.account.id} reason=${error.message}`)
        }
        return
      }
      if (id === 14113) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        try {
          request.decode()
          if (
            request.offset !== payload.length ||
            request.homeHighId !== 0 ||
            request.homeLowId <= 0
          )
            throw new Error('Invalid home ID')
          const owner = await store.refresh(request.homeLowId)
          session.account = await store.refresh(session.account.id)
          new VisitedHomeDataMessage(socket, owner, session.account).send()
          session.visiting = true
          session.npcBattle = null
        } catch (error) {
          console.warn(`[VisitRejected] account=${session.account.id} reason=${error.message}`)
          new ServerErrorMessage(socket, { message: 'This village is unavailable.' }).send()
        }
        return
      }
      if (id === 14715) {
        const Packet = factory.handle(id)
        const request = new Packet(payload)
        try {
          request.decode()
          if (request.offset !== payload.length) throw new Error('Trailing global chat bytes')
          session.account = await store.refresh(session.account.id)
          const command = request.message?.trim().toLowerCase()
          const reply = (message) => new GlobalChatLineMessage(socket, {
            message,
            name: session.account.name,
            level: session.account.level,
            accountLowId: session.account.id
          }).send()
          if (command === '/help' || command === '/packets') {
            reply('/gems <amount> /walls /ping /home /clans /clanranks /playerranks /inbox')
            return
          }
          if (/^\/gems\s+\d+$/.test(command || '')) {
            const amount = Number(command.split(/\s+/)[1])
            if (!Number.isSafeInteger(amount) || amount > 2147483647) {
              reply('Invalid gem amount')
              return
            }
            session.account = (await store.transaction(session.account.id, (account) => {
              account.diamonds = amount
            })).account
            sendHome(session.account)
            return
          }
          if (command === '/walls') {
            if (session.visiting || session.npcBattle) {
              reply('Return to your village first')
              return
            }
            const { account, result } = await store.transaction(session.account.id, upgradeWalls)
            session.account = account
            console.log(`[Walls] account=${account.id} upgraded=${result.upgraded} skipped=${result.skipped}`)
            sendHome(account)
            const details = Object.entries(result.reasons)
              .map(([reason, count]) => `${reason} (${count})`).join(', ')
            const message = result.upgraded || result.skipped
              ? `Walls upgraded: ${result.upgraded}. Skipped: ${result.skipped}.${details ? ' ' + details : ''}`
              : 'No walls found in your village.'
            reply(message)
            return
          }
          if (command === '/ping') {
            new KeepAliveOkMessage(socket).send()
            reply('Sent KeepAliveOk (20108)')
            return
          }
          if (command === '/home') {
            if (session.visiting || session.npcBattle) {
              reply('Return to your village first')
              return
            }
            sendHome(session.account)
            return
          }
          if (command === '/clans') {
            new JoinableAllianceListMessage(socket, await store.alliances.list()).send()
            return
          }
          if (command === '/clanranks') {
            new AllianceRankingListMessage(socket, await store.alliances.rankings()).send()
            return
          }
          if (command === '/playerranks') {
            new AvatarRankingListMessage(socket, await store.avatarRankings()).send()
            return
          }
          if (command === '/inbox') {
            new AvatarStreamMessage(socket, await store.avatarHistory(session.account.id)).send()
            return
          }
          const entry = await store.globalChat(session.account, request.message)
          for (const recipient of sessions.values()) {
            if (recipient.destroyed) continue
            try {
              new GlobalChatLineMessage(recipient, entry).send()
            } catch (error) {
              console.warn(`[ChatDelivery] account=${session.account.id} reason=${error.message}`)
            }
          }
        } catch (error) {
          console.warn(`[ChatRejected] account=${session.account.id} reason=${error.message}`)
        }
        return
      }
      console.log(`[Unsupported] account=${session.account.id} id=${id} bytes=${payload.length}`)
    }
    socket.on('data', (chunk) => {
      if (buffer.length + chunk.length > 2 * 1024 * 1024) return socket.destroy()
      buffer = Buffer.concat([buffer, chunk])
      while (buffer.length >= 7) {
        const id = buffer.readUInt16BE(0),
          size = buffer.readUIntBE(2, 3)
        if (size > 1024 * 1024) return socket.destroy()
        if (buffer.length < 7 + size) break
        if (queued >= 128 || queuedBytes + size > 2 * 1024 * 1024)
          return socket.destroy()
        const body = Buffer.from(buffer.subarray(7, 7 + size))
        buffer = buffer.subarray(7 + size)
        queued++
        queuedBytes += size
        queue = queue
          .then(() => receive(id, body))
          .catch((error) => {
            console.warn(`[ClientError] ${error.message}`)
            socket.destroy()
          })
          .finally(() => {
            queued--
            queuedBytes -= size
          })
      }
    })
    socket.on('error', (error) => console.warn(`[Socket] ${error.code || error.message}`))
    socket.on('close', () => {
      console.log(
        `[Disconnect] peer=${peer} account=${session.account?.id ?? 'none'} read=${socket.bytesRead} written=${socket.bytesWritten} at=${new Date().toISOString()}`
      )
      sockets.delete(socket)
      if (session.account && sessions.get(session.account.id) === socket)
        sessions.delete(session.account.id)
    })
  })
  server.closeClients = () => {
    for (const socket of sockets) socket.destroy()
  }
  return server
}
async function main() {
  const store = new Store(config)
  await store.init()
  const server = createServer(store)
  server.listen(config.port, config.host, () =>
    console.log(
      `[Server] CoC1.70 TCP ${config.host}:${config.port}; MySQL ${config.mysql.database}`
    )
  )
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () => {
      server.closeClients()
      server.close(async () => {
        await store.close()
        process.exit(0)
      })
    })
}
if (require.main === module)
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
module.exports = { createServer }
