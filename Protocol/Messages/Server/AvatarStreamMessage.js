const PiranhaMessage = require('../../PiranhaMessage')


//CoC1.70 ARMv7 native decode VM0xa08b0
class AvatarStreamEntry {
  static encode(stream, entry) {
    stream.writeInt(entry.id) //streamEntryId
    stream.writeInt(entry.accountHighId ?? 0) //senderAccountHighId
    stream.writeInt(entry.accountLowId) //senderAccountLowId
    stream.writeString(entry.name) //senderName
    stream.writeInt(entry.level) //senderLevel
    stream.writeInt(entry.ageSeconds) //ageSeconds
    stream.writeByte(entry.removed ? 1 : 0) //removed
    stream.writeByte(entry.isNew ? 1 : 0) //isNew
  }

  static decode(stream) {
    const id = stream.readInt() //streamEntryId
    const accountHighId = stream.readInt() //senderAccountHighId
    const accountLowId = stream.readInt() //senderAccountLowId
    const name = stream.readString() //senderName
    const level = stream.readInt() //senderLevel
    const ageSeconds = stream.readInt() //ageSeconds
    const removed = stream.readByte() === 1 //removed
    const isNew = stream.readByte() === 1 //isNew
    return { id, accountHighId, accountLowId, name, level, ageSeconds, removed, isNew }
  }
}
const Base = AvatarStreamEntry

//CoC1.70 ARMv7 native decode VM0xa0fb8; type2 getter0xa10c8
class BattleReportStreamEntry {
  static type = 2

  static encode(stream, entry) {
    Base.encode(stream, entry)
    stream.writeString(entry.battleLogJson) //battleLogJson
    stream.writeByte(entry.nativeFlag) //nativeFlag
  }

  static decode(stream) {
    const entry = Base.decode(stream)
    entry.battleLogJson = stream.readString() //battleLogJson
    entry.nativeFlag = stream.readByte() //nativeFlag
    return { type: 2, ...entry }
  }
}
const BattleReport = BattleReportStreamEntry

//CoC1.70 ARMv7 native decode VM0xa1128
//The native accepted getter reads an object flag that encode/decode do not serialize.
class JoinAllianceResponseAvatarStreamEntry {
  static type = 3

  static encode(stream, entry) {
    Base.encode(stream, entry)
    stream.writeInt(entry.alliance.highId) //allianceHighId
    stream.writeInt(entry.alliance.lowId) //allianceLowId
    stream.writeString(entry.alliance.name) //allianceName
    stream.writeInt(entry.alliance.badgeDataId) //badgeDataId
  }

  static decode(stream) {
    const entry = Base.decode(stream)
    const highId = stream.readInt() //allianceHighId
    const lowId = stream.readInt() //allianceLowId
    const name = stream.readString() //allianceName
    const badgeDataId = stream.readInt() //badgeDataId
    entry.alliance = { highId, lowId, name, badgeDataId }
    return { type: 3, ...entry }
  }
}
const JoinResponse = JoinAllianceResponseAvatarStreamEntry

//CoC1.70 ARMv7 native decode VM0xa06d0
class AllianceInvitationAvatarStreamEntry {
  static type = 4

  static encode(stream, entry) {
    Base.encode(stream, entry)
    stream.writeInt(entry.alliance.highId) //allianceHighId
    stream.writeInt(entry.alliance.lowId) //allianceLowId
    stream.writeString(entry.alliance.name) //allianceName
    stream.writeInt(entry.alliance.badgeDataId) //badgeDataId
  }

  static decode(stream) {
    const entry = Base.decode(stream)
    const highId = stream.readInt() //allianceHighId
    const lowId = stream.readInt() //allianceLowId
    const name = stream.readString() //allianceName
    const badgeDataId = stream.readInt() //badgeDataId
    entry.alliance = { highId, lowId, name, badgeDataId }
    return { type: 4, ...entry }
  }
}
const Invitation = AllianceInvitationAvatarStreamEntry

const entries = new Map(
  [BattleReport, JoinResponse, Invitation].map((Entry) => [Entry.type, Entry])
)

//CoC1.70 ARMv7 native factory VM0xa0a18
class AvatarStreamEntryFactory {
  static encode(stream, entry) {
    const Entry = entries.get(entry.type)
    if (!Entry) throw new Error(`Unknown avatar stream entry ${entry.type}`)
    stream.writeInt(entry.type) //streamEntryType
    Entry.encode(stream, entry)
  }

  static decode(stream) {
    const type = stream.readInt() //streamEntryType
    const Entry = entries.get(type)
    if (!Entry) throw new Error(`Unknown avatar stream entry ${type}`)
    return Entry.decode(stream)
  }
}
const Factory = AvatarStreamEntryFactory

//CoC1.70 ARMv7 native decode VM0xa0d24
class AvatarStreamMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24411
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //streamEntryCount
    for (const entry of this.entries || []) {
      Factory.encode(this, entry)
    }
  }

  decode() {
    const count = this.readInt() //streamEntryCount
    if (count < -1 || count > 1000) throw new Error('Invalid alliance stream length')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      this.entries.push(Factory.decode(this))
    }
  }
}

module.exports = AvatarStreamMessage
