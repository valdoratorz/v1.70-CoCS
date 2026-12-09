const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 decode VM0x9d49c; getters confirm header field semantics

//CoC1.70 ARMv7 decode VM0x9db68; role/level/score getters VM0x9dbd8..0x9dbec

//CoC1.70 ARMv7 decode VM0x9d08c

//CoC1.70 ARMv7 native decode VM0x9cf14
class AllianceDataMessage extends PiranhaMessage {
  constructor(client, alliance) {
    super()
    this.id = 24301
    this.client = client
    this.alliance = alliance
  }

  encode() {
    this.encodeFull(this.alliance)
  }

  decode() {
    this.alliance = this.decodeFull()
  }

  encodeHeader(alliance) {
    this.writeInt(alliance.highId ?? 0) //allianceHighId
    this.writeInt(alliance.lowId) //allianceLowId
    this.writeString(alliance.name) //allianceName
    this.writeInt(alliance.badgeDataId) //badgeDataId
    this.writeInt(alliance.type) //allianceType
    this.writeInt(alliance.memberCount) //memberCount
    this.writeInt(alliance.score) //score
  }

  decodeHeader() {
    const highId = this.readInt() //allianceHighId
    const lowId = this.readInt() //allianceLowId
    const name = this.readString() //allianceName
    const badgeDataId = this.readInt() //badgeDataId
    const type = this.readInt() //allianceType
    const memberCount = this.readInt() //memberCount
    const score = this.readInt() //score
    return { highId, lowId, name, badgeDataId, type, memberCount, score }
  }

  encodeMember(member) {
    this.writeInt(member.accountHighId ?? 0) //accountHighId
    this.writeInt(member.accountLowId) //accountLowId
    this.writeString(member.name) //name
    this.writeString(member.nativeString ?? null) //nativeString
    this.writeInt(member.role) //role
    this.writeInt(member.level) //expLevel
    this.writeInt(member.score) //score
    this.writeByte(member.home ? 1 : 0) //hasHomeId
    if (member.home) {
      this.writeInt(member.home.highId) //homeHighId
      this.writeInt(member.home.lowId) //homeLowId
    }
  }

  decodeMember() {
    const accountHighId = this.readInt() //accountHighId
    const accountLowId = this.readInt() //accountLowId
    const name = this.readString() //name
    const nativeString = this.readString() //nativeString
    const role = this.readInt() //role
    const level = this.readInt() //expLevel
    const score = this.readInt() //score
    const hasHomeId = this.readByte() //hasHomeId
    let home = null
    if (hasHomeId === 1) {
      const highId = this.readInt() //homeHighId
      const lowId = this.readInt() //homeLowId
      home = { highId, lowId }
    }
    return { accountHighId, accountLowId, name, nativeString, role, level, score, home }
  }

  encodeFull(alliance) {
    this.encodeHeader(alliance)
    this.writeString(alliance.description) //description
    this.writeInt(alliance.members == null ? -1 : alliance.members.length) //memberCount
    for (const member of alliance.members || []) this.encodeMember(member)
  }

  decodeFull() {
    const alliance = this.decodeHeader()
    alliance.description = this.readString() //description
    const count = this.readInt() //memberCount
    if (count < -1 || count > 1000) throw new Error('Invalid alliance member count')
    alliance.members = count === -1 ? null : []
    for (let i = 0; i < count; i++) alliance.members.push(this.decodeMember())
    return alliance
  }
}

module.exports = AllianceDataMessage
