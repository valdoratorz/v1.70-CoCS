const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 decode VM0x9db68; role/level/score getters VM0x9dbd8..0x9dbec

//CoC1.70 ARMv7 native decode VM0x9dd3c
class AllianceMemberMessage extends PiranhaMessage {
  constructor(client, member) {
    super()
    this.id = 24308
    this.client = client
    this.member = member
  }

  encode() {
    this.encodeMember(this.member)
  }

  decode() {
    this.member = this.decodeMember()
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
}

module.exports = AllianceMemberMessage
